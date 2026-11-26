import { Linking, Platform } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";

const SAVED_PLACES_KEY = "learnova_saved_study_places";

export async function fetchCurrentLocation() {
  const permission = await Location.requestForegroundPermissionsAsync();
  if (!permission.granted) {
    throw new Error(
      permission.canAskAgain
        ? "Location access is needed to show your coordinates and nearby study places."
        : "Location access is blocked. Enable it in device settings when you want to use Nearby Study Places.",
    );
  }

  const servicesEnabled = await Location.hasServicesEnabledAsync();
  if (!servicesEnabled) {
    throw new Error("Device GPS / location services are turned off. Enable location services and try again.");
  }

  const position = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  let addressLabel = "";
  try {
    const addresses = await Location.reverseGeocodeAsync(position.coords);
    if (addresses && addresses.length) {
      const address = addresses[0];
      addressLabel = [address.name, address.street, address.city, address.region]
        .filter(Boolean)
        .filter((value, index, list) => list.indexOf(value) === index)
        .join(", ");
    }
  } catch {
    addressLabel = "";
  }

  return {
    coords: position.coords,
    address: addressLabel,
  };
}

export async function searchNearbyStudyPlaces(coords) {
  const query = `[out:json][timeout:20];(node["amenity"="library"](around:3000,${coords.latitude},${coords.longitude});way["amenity"="library"](around:3000,${coords.latitude},${coords.longitude});node["amenity"="cafe"](around:1500,${coords.latitude},${coords.longitude}););out center tags;`;
  const response = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `data=${encodeURIComponent(query)}`,
  });

  if (!response.ok) {
    throw new Error("The OpenStreetMap places service is currently unavailable. You can still open your location in your device maps app.");
  }

  const data = await response.json();
  return (data.elements || [])
    .map((item) => {
      const latitude = item.lat ?? item.center?.lat;
      const longitude = item.lon ?? item.center?.lon;
      if (typeof latitude !== "number" || typeof longitude !== "number") return null;
      const amenity = item.tags?.amenity === "cafe" ? "Study cafe" : "Library";
      return {
        id: String(item.id),
        name: item.tags?.name || amenity,
        kind: amenity,
        distance: distanceKm(coords.latitude, coords.longitude, latitude, longitude),
        latitude,
        longitude,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 12);
}

export async function openInMapsApp(latitude, longitude, label = "Study Location") {
  const encodedLabel = encodeURIComponent(label);
  const url = Platform.select({
    ios: `http://maps.apple.com/?ll=${latitude},${longitude}&q=${encodedLabel}`,
    android: `geo:${latitude},${longitude}?q=${latitude},${longitude}(${encodedLabel})`,
    default: `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`,
  });

  const canOpen = await Linking.canOpenURL(url);
  if (canOpen) {
    await Linking.openURL(url);
    return;
  }

  const fallbackUrl = `https://www.google.com/maps/search/?api=1&query=${latitude},${longitude}`;
  await Linking.openURL(fallbackUrl);
}

export async function loadSavedStudyPlaces() {
  const raw = await AsyncStorage.getItem(SAVED_PLACES_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveStudyPlace(place) {
  const existing = await loadSavedStudyPlaces();
  const next = [
    place,
    ...existing.filter((item) => item.id !== place.id),
  ].slice(0, 20);
  await AsyncStorage.setItem(SAVED_PLACES_KEY, JSON.stringify(next));
  return next;
}

export async function removeSavedStudyPlace(placeId) {
  const existing = await loadSavedStudyPlaces();
  const next = existing.filter((item) => item.id !== placeId);
  await AsyncStorage.setItem(SAVED_PLACES_KEY, JSON.stringify(next));
  return next;
}

export function distanceKm(lat1, lon1, lat2, lon2) {
  const radians = (degrees) => (degrees * Math.PI) / 180;
  const latitudeDifference = radians(lat2 - lat1);
  const longitudeDifference = radians(lon2 - lon1);
  const a =
    Math.sin(latitudeDifference / 2) ** 2 +
    Math.cos(radians(lat1)) * Math.cos(radians(lat2)) * Math.sin(longitudeDifference / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

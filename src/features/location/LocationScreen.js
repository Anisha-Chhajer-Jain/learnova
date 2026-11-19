import { useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import * as Location from "expo-location";
import { EmptyState } from "../../components/FeedbackPanel";
import AppDialog from "../../components/AppDialog";
import colors from "../../theme/colors";

export default function LocationScreen() {
  const [location, setLocation] = useState(null);
  const [place, setPlace] = useState("");
  const [libraries, setLibraries] = useState([]);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [searchingLibraries, setSearchingLibraries] = useState(false);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null);

  async function getCurrentLocation() {
    setLoadingLocation(true);
    setError("");
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        setError(permission.canAskAgain
          ? "Location access is needed to show your coordinates and nearby libraries."
          : "Location access is blocked. Enable it in device settings when you want to use nearby search.");
        return;
      }

      if (!await Location.hasServicesEnabledAsync()) {
        setError("Turn on device location services and try again.");
        return;
      }

      const result = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setLocation(result.coords);
      setLibraries([]);
      const addresses = await Location.reverseGeocodeAsync(result.coords);
      if (addresses.length) {
        const address = addresses[0];
        setPlace([address.name, address.street, address.city, address.region]
          .filter(Boolean)
          .filter((value, index, list) => list.indexOf(value) === index)
          .join(", "));
      } else {
        setPlace("");
      }
    } catch (locationError) {
      setError(locationError.message || "Could not get your location.");
    } finally {
      setLoadingLocation(false);
    }
  }

  function confirmLibrarySearch() {
    if (!location) {
      setError("Get your current location before searching nearby.");
      return;
    }
    setDialog({
      title: "Search nearby libraries?",
      message: "Your approximate coordinates will be sent to OpenStreetMap's public map service to find nearby libraries.",
      confirmLabel: "Search",
      onConfirm: () => {
        setDialog(null);
        findLibraries(location);
      },
    });
  }

  async function findLibraries(coords) {
    setSearchingLibraries(true);
    setError("");
    try {
      const query = `[out:json][timeout:20];(node["amenity"="library"](around:3000,${coords.latitude},${coords.longitude});way["amenity"="library"](around:3000,${coords.latitude},${coords.longitude}););out center tags;`;
      const response = await fetch("https://overpass-api.de/api/interpreter", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: `data=${encodeURIComponent(query)}`,
      });
      if (!response.ok) throw new Error("The nearby map service is unavailable. Try again later.");
      const data = await response.json();
      const results = (data.elements || []).map((item) => {
        const latitude = item.lat ?? item.center?.lat;
        const longitude = item.lon ?? item.center?.lon;
        if (typeof latitude !== "number" || typeof longitude !== "number") return null;
        return {
          id: String(item.id),
          name: item.tags?.name || "Library",
          distance: distanceKm(coords.latitude, coords.longitude, latitude, longitude),
          latitude,
          longitude,
        };
      }).filter(Boolean).sort((a, b) => a.distance - b.distance).slice(0, 10);
      setLibraries(results);
    } catch (searchError) {
      setError(searchError.message || "Could not find nearby libraries.");
    } finally {
      setSearchingLibraries(false);
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.eyebrow}>ONLY WHEN YOU ASK</Text>
        <Text style={styles.title}>Nearby resources</Text>
        <Text style={styles.description}>
          UniFlow checks your location only after you tap the button. Your
          coordinates stay on this device unless you separately choose to
          search the public OpenStreetMap data service.
        </Text>

        <Pressable accessibilityRole="button" disabled={loadingLocation} onPress={getCurrentLocation} style={styles.primaryButton}>
          {loadingLocation ? <ActivityIndicator color="#fff" /> : <Text style={styles.primaryText}>Get my current location</Text>}
        </Pressable>

        {location ? (
          <View style={styles.locationCard}>
            <Text style={styles.cardTitle}>Your location</Text>
            {place ? <Text style={styles.place}>{place}</Text> : null}
            <Text style={styles.coordinate}>Latitude · {location.latitude.toFixed(5)}</Text>
            <Text style={styles.coordinate}>Longitude · {location.longitude.toFixed(5)}</Text>
            <Pressable accessibilityRole="button" disabled={searchingLibraries} onPress={confirmLibrarySearch} style={styles.secondaryButton}>
              {searchingLibraries ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.secondaryText}>Find libraries within 3 km</Text>}
            </Pressable>
          </View>
        ) : null}

        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {libraries.length ? (
          <View style={styles.results}>
            <Text style={styles.cardTitle}>Nearby libraries</Text>
            {libraries.map((library) => (
              <View key={library.id} style={styles.libraryRow}>
                <View style={styles.libraryCopy}>
                  <Text style={styles.libraryName}>{library.name}</Text>
                  <Text style={styles.coordinate}>{library.latitude.toFixed(4)}, {library.longitude.toFixed(4)}</Text>
                </View>
                <Text style={styles.distance}>{library.distance.toFixed(1)} km</Text>
              </View>
            ))}
          </View>
        ) : location && !searchingLibraries ? (
          <EmptyState title="No libraries found yet" description="Try again from another location or later." />
        ) : null}
      </ScrollView>
      <AppDialog
        visible={Boolean(dialog)}
        title={dialog?.title}
        message={dialog?.message}
        confirmLabel={dialog?.confirmLabel}
        onCancel={() => setDialog(null)}
        onConfirm={dialog?.onConfirm}
      />
    </SafeAreaView>
  );
}

function distanceKm(lat1, lon1, lat2, lon2) {
  const radians = (degrees) => degrees * Math.PI / 180;
  const latitudeDifference = radians(lat2 - lat1);
  const longitudeDifference = radians(lon2 - lon1);
  const a = Math.sin(latitudeDifference / 2) ** 2
    + Math.cos(radians(lat1)) * Math.cos(radians(lat2))
    * Math.sin(longitudeDifference / 2) ** 2;
  return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { padding: 22, paddingBottom: 32 },
  eyebrow: { color: colors.primary, fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  title: { color: colors.text, fontSize: 25, fontWeight: "800", marginTop: 8 },
  description: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 9, marginBottom: 18 },
  primaryButton: { minHeight: 50, borderRadius: 14, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  primaryText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  secondaryButton: { minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.primary, alignItems: "center", justifyContent: "center", marginTop: 16, paddingHorizontal: 14 },
  secondaryText: { color: colors.primary, fontSize: 12, fontWeight: "700" },
  locationCard: { backgroundColor: colors.surface, borderRadius: 17, borderWidth: 1, borderColor: colors.border, padding: 17, marginTop: 16 },
  cardTitle: { color: colors.text, fontSize: 14, fontWeight: "800", marginBottom: 10 },
  place: { color: colors.text, fontSize: 13, fontWeight: "600", marginBottom: 8 },
  coordinate: { color: colors.muted, fontSize: 11, marginTop: 5 },
  error: { color: colors.danger, backgroundColor: "#fff1f3", borderRadius: 12, padding: 12, marginTop: 14, fontSize: 12, lineHeight: 18 },
  results: { backgroundColor: colors.surface, borderRadius: 17, borderWidth: 1, borderColor: colors.border, padding: 16, marginTop: 16 },
  libraryRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "#f0f0f5", paddingVertical: 11, gap: 8 },
  libraryCopy: { flex: 1 },
  libraryName: { color: colors.text, fontSize: 12, fontWeight: "700" },
  distance: { color: colors.primary, fontSize: 11, fontWeight: "800" },
});

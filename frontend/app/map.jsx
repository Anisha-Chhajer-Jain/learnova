import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { EmptyState } from "../components/FeedbackPanel";
import AppDialog from "../components/AppDialog";
import useResponsive from "../hooks/useResponsive";
import {
  fetchCurrentLocation,
  loadSavedStudyPlaces,
  openInMapsApp,
  removeSavedStudyPlace,
  saveStudyPlace,
  searchNearbyStudyPlaces,
} from "../utils/locationService";
import colors from "../constants/theme";

export default function LocationScreen() {
  const { horizontalPadding, centeredContainer } = useResponsive();
  const [location, setLocation] = useState(null);
  const [place, setPlace] = useState("");
  const [nearbyPlaces, setNearbyPlaces] = useState([]);
  const [savedPlaces, setSavedPlaces] = useState([]);
  const [loadingLocation, setLoadingLocation] = useState(false);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState(null);

  useEffect(() => {
    loadSavedStudyPlaces()
      .then(setSavedPlaces)
      .catch(() => {});
  }, []);

  async function getCurrentLocation() {
    setLoadingLocation(true);
    setError("");
    setStatusMessage("");
    try {
      const result = await fetchCurrentLocation();
      setLocation(result.coords);
      setPlace(result.address);
      setNearbyPlaces([]);
      setStatusMessage("Current location updated.");
    } catch (locationError) {
      setError(locationError.message || "Could not get your location.");
    } finally {
      setLoadingLocation(false);
    }
  }

  function confirmPlaceSearch() {
    if (!location) {
      setError("Get your current location before searching nearby.");
      return;
    }
    setDialog({
      title: "Search nearby study places?",
      message: "Your approximate coordinates will be sent to OpenStreetMap's public map service to find nearby libraries and study cafes.",
      confirmLabel: "Search",
      onConfirm: () => {
        setDialog(null);
        findNearbyPlaces(location);
      },
    });
  }

  async function findNearbyPlaces(coords) {
    setSearchingPlaces(true);
    setError("");
    setStatusMessage("");
    try {
      const results = await searchNearbyStudyPlaces(coords);
      setNearbyPlaces(results);
      if (!results.length) {
        setStatusMessage("No libraries or study cafes were returned in this radius. You can still open your location in Maps.");
      }
    } catch (searchError) {
      setError(searchError.message || "Could not find nearby study places.");
    } finally {
      setSearchingPlaces(false);
    }
  }

  async function handleSavePlace(item) {
    try {
      const next = await saveStudyPlace(item);
      setSavedPlaces(next);
      setStatusMessage(`Saved "${item.name}" to your study places.`);
    } catch {
      setError("Could not save this study location.");
    }
  }

  async function handleRemoveSavedPlace(placeId) {
    try {
      const next = await removeSavedStudyPlace(placeId);
      setSavedPlaces(next);
    } catch {
      setError("Could not remove saved location.");
    }
  }

  async function handleOpenMaps(latitude, longitude, label) {
    setError("");
    try {
      await openInMapsApp(latitude, longitude, label);
    } catch (mapError) {
      setError(mapError.message || "Could not open an external maps app.");
    }
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={[styles.container, { paddingHorizontal: horizontalPadding }, centeredContainer]}>
        <Text style={styles.eyebrow}>NEARBY STUDY PLACES</Text>
        <Text style={styles.title}>Discover study spaces</Text>
        <Text style={styles.description}>
          Learnova checks your foreground location only when you tap below. It never tracks your location in the background.
        </Text>

        <Pressable accessibilityRole="button" disabled={loadingLocation} onPress={getCurrentLocation} style={styles.primaryButton}>
          {loadingLocation ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.primaryText}>{location ? "Refresh location" : "Get my current location"}</Text>
          )}
        </Pressable>

        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
        {statusMessage ? <Text accessibilityRole="status" style={styles.status}>{statusMessage}</Text> : null}

        {location ? (
          <View style={styles.locationCard}>
            <Text style={styles.cardTitle}>Your current location</Text>
            {place ? <Text style={styles.place}>{place}</Text> : null}
            <Text style={styles.coordinate}>Latitude · {location.latitude.toFixed(5)}</Text>
            <Text style={styles.coordinate}>Longitude · {location.longitude.toFixed(5)}</Text>
            <View style={styles.cardActions}>
              <Pressable accessibilityRole="button" disabled={searchingPlaces} onPress={confirmPlaceSearch} style={styles.secondaryButton}>
                {searchingPlaces ? (
                  <ActivityIndicator color={colors.primary} />
                ) : (
                  <Text style={styles.secondaryText}>Find nearby libraries</Text>
                )}
              </Pressable>
              <Pressable
                accessibilityRole="button"
                onPress={() => handleOpenMaps(location.latitude, location.longitude, place || "My Study Location")}
                style={styles.secondaryButton}
              >
                <Text style={styles.secondaryText}>Open in Maps</Text>
              </Pressable>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() =>
                handleSavePlace({
                  id: `current-${location.latitude.toFixed(4)}-${location.longitude.toFixed(4)}`,
                  name: place || "Current Study Spot",
                  kind: "Saved spot",
                  latitude: location.latitude,
                  longitude: location.longitude,
                })
              }
              style={styles.saveSpotButton}
            >
              <Text style={styles.saveSpotText}>Save current spot</Text>
            </Pressable>
          </View>
        ) : null}

        {nearbyPlaces.length ? (
          <View style={styles.results}>
            <Text style={styles.cardTitle}>Nearby libraries & study spaces</Text>
            {nearbyPlaces.map((item) => (
              <View key={item.id} style={styles.placeRow}>
                <View style={styles.placeCopy}>
                  <Text style={styles.placeName}>{item.name}</Text>
                  <Text style={styles.coordinate}>
                    {item.kind} · {item.distance.toFixed(1)} km away
                  </Text>
                </View>
                <View style={styles.placeActions}>
                  <Pressable accessibilityRole="button" onPress={() => handleSavePlace(item)} style={styles.smallButton}>
                    <Text style={styles.smallButtonText}>Save</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={() => handleOpenMaps(item.latitude, item.longitude, item.name)} style={styles.smallButton}>
                    <Text style={styles.smallButtonText}>Maps</Text>
                  </Pressable>
                </View>
              </View>
            ))}
          </View>
        ) : location && !searchingPlaces ? (
          <View style={styles.emptyWrap}>
            <EmptyState
              title="No nearby places loaded yet"
              description="Tap 'Find nearby libraries' to query OpenStreetMap, or tap 'Open in Maps' to explore in your maps app."
            />
          </View>
        ) : null}

        <View style={styles.results}>
          <Text style={styles.cardTitle}>Saved study locations ({savedPlaces.length})</Text>
          {savedPlaces.length ? (
            savedPlaces.map((item) => (
              <View key={item.id} style={styles.placeRow}>
                <View style={styles.placeCopy}>
                  <Text style={styles.placeName}>{item.name}</Text>
                  <Text style={styles.coordinate}>
                    {item.latitude.toFixed(4)}, {item.longitude.toFixed(4)}
                  </Text>
                </View>
                <View style={styles.placeActions}>
                  <Pressable accessibilityRole="button" onPress={() => handleOpenMaps(item.latitude, item.longitude, item.name)} style={styles.smallButton}>
                    <Text style={styles.smallButtonText}>Maps</Text>
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={() => handleRemoveSavedPlace(item.id)} style={styles.removeButton}>
                    <Text style={styles.removeButtonText}>Remove</Text>
                  </Pressable>
                </View>
              </View>
            ))
          ) : (
            <Text style={styles.coordinate}>No saved study locations yet. Save your current spot or a nearby library.</Text>
          )}
        </View>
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

const styles = StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: colors.background },
  container: { padding: 22, paddingBottom: 32 },
  eyebrow: { color: colors.primary, fontSize: 10, fontWeight: "800", letterSpacing: 1.5 },
  title: { color: colors.text, fontSize: 25, fontWeight: "800", marginTop: 8 },
  description: { color: colors.muted, fontSize: 13, lineHeight: 20, marginTop: 9, marginBottom: 18 },
  primaryButton: { minHeight: 50, borderRadius: 14, backgroundColor: colors.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 18 },
  primaryText: { color: "#fff", fontSize: 13, fontWeight: "800" },
  cardActions: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 14 },
  secondaryButton: { flex: 1, minHeight: 44, borderRadius: 12, borderWidth: 1, borderColor: colors.primary, alignItems: "center", justifyContent: "center", paddingHorizontal: 10 },
  secondaryText: { color: colors.primary, fontSize: 12, fontWeight: "700", textAlign: "center" },
  saveSpotButton: { marginTop: 10, minHeight: 40, borderRadius: 10, backgroundColor: "#eeedff", alignItems: "center", justifyContent: "center" },
  saveSpotText: { color: colors.primaryDark, fontSize: 12, fontWeight: "700" },
  locationCard: { backgroundColor: colors.surface, borderRadius: 17, borderWidth: 1, borderColor: colors.border, padding: 17, marginTop: 16 },
  cardTitle: { color: colors.text, fontSize: 14, fontWeight: "800", marginBottom: 10 },
  place: { color: colors.text, fontSize: 13, fontWeight: "600", marginBottom: 8 },
  coordinate: { color: colors.muted, fontSize: 11, marginTop: 4 },
  error: { color: colors.danger, backgroundColor: "#fff1f3", borderRadius: 12, padding: 12, marginTop: 14, fontSize: 12, lineHeight: 18 },
  status: { color: colors.success, backgroundColor: "#eaf7f2", borderRadius: 12, padding: 12, marginTop: 14, fontSize: 12, lineHeight: 18 },
  results: { backgroundColor: colors.surface, borderRadius: 17, borderWidth: 1, borderColor: colors.border, padding: 16, marginTop: 16 },
  emptyWrap: { marginTop: 12 },
  placeRow: { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", borderTopWidth: 1, borderTopColor: "#f0f0f5", paddingVertical: 11, gap: 8 },
  placeCopy: { flex: 1, minWidth: 160 },
  placeName: { color: colors.text, fontSize: 12, fontWeight: "700" },
  placeActions: { flexDirection: "row", gap: 6 },
  smallButton: { borderRadius: 8, backgroundColor: "#eeedff", paddingVertical: 6, paddingHorizontal: 10 },
  smallButtonText: { color: colors.primaryDark, fontSize: 11, fontWeight: "800" },
  removeButton: { borderRadius: 8, backgroundColor: "#fff1f3", paddingVertical: 6, paddingHorizontal: 10 },
  removeButtonText: { color: colors.danger, fontSize: 11, fontWeight: "700" },
});

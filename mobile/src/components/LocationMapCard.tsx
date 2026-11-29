import React, { useMemo } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { WebView } from 'react-native-webview';
import { MapPin, MapPinOff } from 'lucide-react-native';
import { cardShadow, colors, radii, spacing, typography } from '../theme';
import { LocationPoint } from '../types/models';

interface LocationMapCardProps {
  location: LocationPoint | null;
  height?: number;
  subtitle?: string;
  updatedLabel?: string;
  unavailableMessage?: string;
  onRequestLocation?: () => void;
}

function buildLeafletHtml(lat: number, lng: number): string {
  return `<!DOCTYPE html>
<html>
  <head>
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
    <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
    <style>
      html, body, #map { margin: 0; padding: 0; width: 100%; height: 100%; background: #E5EFEB; }
      .leaflet-control-attribution { font-size: 9px !important; opacity: 0.7; }
      .careband-pin {
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: #159B78;
        border: 3px solid #FFFFFF;
        box-shadow: 0 2px 8px rgba(21, 155, 120, 0.55);
      }
    </style>
  </head>
  <body>
    <div id="map"></div>
    <script>
      var map = L.map('map', { zoomControl: false, dragging: false, scrollWheelZoom: false, doubleClickZoom: false, touchZoom: false }).setView([${lat}, ${lng}], 15);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap'
      }).addTo(map);
      var icon = L.divIcon({ className: '', html: '<div class="careband-pin"></div>', iconSize: [20, 20], iconAnchor: [10, 10] });
      L.marker([${lat}, ${lng}], { icon: icon }).addTo(map);
    </script>
  </body>
</html>`;
}

export const LocationMapCard: React.FC<LocationMapCardProps> = ({
  location,
  height = 175,
  subtitle,
  updatedLabel,
  unavailableMessage = 'Location permission or GPS is off.',
  onRequestLocation,
}) => {
  const latitude = location?.latitude ?? 0;
  const longitude = location?.longitude ?? 0;
  const labelText = updatedLabel || subtitle || 'Updated just now';

  const html = useMemo(
    () => (location ? buildLeafletHtml(latitude, longitude) : ''),
    [location, latitude, longitude],
  );

  if (!location) {
    return (
      <View style={[styles.card, styles.unavailableCard, { height }]}>
        <View style={styles.unavailableIconWrap}>
          <MapPinOff size={24} color={colors.textSecondary} />
        </View>
        <Text style={styles.unavailableTitle}>Location Unavailable</Text>
        <Text style={styles.unavailableSub}>{unavailableMessage}</Text>
        {onRequestLocation ? (
          <TouchableOpacity
            style={styles.enableBtn}
            onPress={onRequestLocation}
            activeOpacity={0.85}>
            <Text style={styles.enableBtnText}>Enable Location</Text>
          </TouchableOpacity>
        ) : null}
      </View>
    );
  }

  return (
    <View style={[styles.card, { height }]}>
      <WebView
        source={{ html }}
        style={StyleSheet.absoluteFill}
        scrollEnabled={false}
        pointerEvents="none"
        originWhitelist={['*']}
      />

      <View style={styles.overlayBadge}>
        <View style={styles.pinWrap}>
          <MapPin size={15} color={colors.primary} />
        </View>
        <View>
          <Text style={styles.overlayTitle}>Live Location</Text>
          <Text style={styles.overlaySub}>{labelText}</Text>
        </View>
      </View>

      <View style={styles.coordsPill}>
        <Text style={styles.coordsText}>
          {latitude.toFixed(4)}, {longitude.toFixed(4)}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: radii.lg,
    overflow: 'hidden',
    backgroundColor: colors.secondaryBackground,
    borderWidth: 1,
    borderColor: colors.border,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
    position: 'relative',
    ...cardShadow,
  },
  overlayBadge: {
    position: 'absolute',
    top: spacing.sm + 2,
    left: spacing.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.94)',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs + 2,
    borderRadius: radii.md,
    ...cardShadow,
  },
  pinWrap: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.secondaryBackground,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.xs + 2,
  },
  overlayTitle: {
    ...typography.cardTitle,
    fontSize: 13,
  },
  overlaySub: {
    ...typography.caption,
    fontSize: 11,
  },
  coordsPill: {
    position: 'absolute',
    bottom: spacing.sm,
    right: spacing.sm,
    backgroundColor: 'rgba(23, 43, 40, 0.78)',
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radii.sm,
  },
  coordsText: {
    color: colors.white,
    fontSize: 10.5,
    fontWeight: '500',
  },
  unavailableCard: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  unavailableIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.white,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs + 2,
    ...cardShadow,
  },
  unavailableTitle: {
    ...typography.cardTitle,
    fontSize: 15,
    marginBottom: 2,
  },
  unavailableSub: {
    ...typography.caption,
    fontSize: 12,
    textAlign: 'center',
    marginBottom: spacing.sm + 2,
  },
  enableBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: spacing.md + 4,
    paddingVertical: spacing.xs + 4,
    borderRadius: radii.md,
  },
  enableBtnText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: '600',
  },
});

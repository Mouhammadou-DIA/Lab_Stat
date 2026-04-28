import React, { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import i18n from '../../i18n'

// Couleur selon valeur (heatmap NEET)
function getColor(value, max) {
  if (!value) return '#e2e8f0'
  const ratio = value / max
  if (ratio > 0.8) return '#ef4444'
  if (ratio > 0.6) return '#f97316'
  if (ratio > 0.4) return '#f59e0b'
  if (ratio > 0.2) return '#84cc16'
  return '#10b981'
}

export function SenegalMap({
  geojsonUrl,
  data = [],           // [{ id_commune, value, label }]
  valueKey = 'value',
  colorMode = 'neet',  // 'neet' | 'demandes' | 'offres'
  height = '420px',
  onSelect,            // callback quand on clique une zone
}) {
  const mapRef     = useRef(null)
  const leafletRef = useRef(null)
  const layerRef   = useRef(null)
  const [selected, setSelected] = useState(null)

  useEffect(() => {
    if (leafletRef.current) return

    leafletRef.current = L.map(mapRef.current, {
      center:       [14.4974, -14.4524], // Centre Sénégal
      zoom:         7,
      zoomControl:  true,
      scrollWheelZoom: true,
    })

    // Fond de carte sobre
    L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
      attribution: '© OpenStreetMap © CARTO',
      subdomains:  'abcd',
      maxZoom:     19,
    }).addTo(leafletRef.current)
  }, [])

  useEffect(() => {
    if (!leafletRef.current || !geojsonUrl) return

    fetch(geojsonUrl)
      .then((r) => r.json())
      .then((geojson) => {
        if (layerRef.current) {
          leafletRef.current.removeLayer(layerRef.current)
        }

        const maxVal = Math.max(...data.map((d) => d[valueKey] || 0), 1)

        layerRef.current = L.geoJSON(geojson, {
          pointToLayer(feature, latlng) {
            const found = data.find(
              (d) => d.id_commune === feature.properties.id_commune
                  || d.name === feature.properties.name
            )
            const val   = found?.[valueKey] || 0
            const color = getColor(val, maxVal)

            return L.circleMarker(latlng, {
              radius:      val ? Math.max(5, Math.min(18, (val / maxVal) * 20)) : 5,
              fillColor:   color,
              color:       '#fff',
              weight:      1.5,
              opacity:     1,
              fillOpacity: 0.85,
            })
          },
          onEachFeature(feature, layer) {
            const found = data.find(
              (d) => d.id_commune === feature.properties.id_commune
                  || d.name === feature.properties.name
            )
            layer.bindTooltip(
              `<div style="font-family:IBM Plex Sans,sans-serif;font-size:12px;padding:4px 8px">
                <strong>${feature.properties.name}</strong><br/>
                ${found ? `${valueKey}: <b>${found[valueKey]?.toLocaleString(i18n.language?.startsWith('fr') ? 'fr-FR' : 'en-US')}</b>` : i18n.t('map.no_data_for_area')}
              </div>`,
              { sticky: true, className: 'leaflet-tooltip-custom' }
            )
            layer.on('click', () => {
              setSelected(feature.properties)
              onSelect?.(feature.properties)
            })
          },
        }).addTo(leafletRef.current)
      })
      .catch(console.error)
  }, [geojsonUrl, data, valueKey])

  return (
    <div className="card overflow-hidden">
      <div ref={mapRef} style={{ height, width: '100%' }} />
      {selected && (
        <div className="px-4 py-3 border-t border-neutral-100 bg-neutral-50 text-sm">
          <span className="font-medium text-neutral-700">{selected.name}</span>
          {selected.region && (
            <span className="text-neutral-400 ml-2">· {selected.region}</span>
          )}
        </div>
      )}
    </div>
  )
}

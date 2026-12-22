import { Box, Map as MapIcon } from 'lucide-react';

export type MapView = '3d' | 'flat';

/** The 3D / Flat switch that sits inside the map, in its top-right corner. */
export default function MapViewSwitch({ view, onChange }: { view: MapView; onChange: (v: MapView) => void }) {
  return (
    <div className="hm-switch" role="group" aria-label="Map style">
      <button type="button" aria-pressed={view === '3d'} onClick={() => onChange('3d')} title="3D satellite map">
        <Box className="w-3.5 h-3.5" aria-hidden="true" /> 3D
      </button>
      <button type="button" aria-pressed={view === 'flat'} onClick={() => onChange('flat')} title="Flat political map">
        <MapIcon className="w-3.5 h-3.5" aria-hidden="true" /> Flat
      </button>
    </div>
  );
}

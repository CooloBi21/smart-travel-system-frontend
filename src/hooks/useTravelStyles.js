import { useEffect, useState } from 'react';
import { getTravelStyleDisplay } from '../api/travel-styles';

let pending;
let generation = 0;
export function invalidateTravelStyles() {
  generation += 1;
  pending = null;
  window.dispatchEvent(new Event('sts-travel-styles-changed'));
}

export default function useTravelStyles() {
  const [state, setState] = useState({ styles: [], loading: true, error: '' });
  useEffect(() => {
    let active = true;
    const load = () => {
      const currentGeneration = generation;
      if (!pending) {
        const request = getTravelStyleDisplay().then((styles) => {
          if (!Array.isArray(styles)) throw new Error('Invalid travel style catalog');
          return styles;
        }).catch((error) => { if (pending === request) pending = null; throw error; });
        pending = request;
      }
      pending.then((styles) => { if (active && generation === currentGeneration) setState({ styles, loading: false, error: '' }); })
        .catch(() => { if (active && generation === currentGeneration) setState({ styles: [], loading: false, error: 'Không thể tải phong cách du lịch.' }); });
    };
    load();
    window.addEventListener('sts-travel-styles-changed', load);
    return () => { active = false; window.removeEventListener('sts-travel-styles-changed', load); };
  }, []);
  return { ...state, label: (code) => state.styles.find((style) => style.code === code)?.name || code };
}

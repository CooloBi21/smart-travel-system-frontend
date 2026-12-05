import { useEffect, useState } from 'react';
import { Heart } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { addFavorite, getFavorite, removeFavorite } from '../../api/favorites.api';
import './favorites.css';

export default function FavoriteButton({ tourId }) {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [favorite, setFavorite] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!isAuthenticated || user?.roleCode !== 'CUSTOMER' || !tourId) return undefined;
    const load = async () => {
      try { const result = await getFavorite(tourId); if (active) { setFavorite(result.favorite); setError(''); } }
      catch { if (active) setError('Không thể tải trạng thái yêu thích.'); }
    };
    load();
    const sync = (event) => { if (Number(event.detail.id) === Number(tourId)) setFavorite(event.detail.favorite); };
    window.addEventListener('sts-favorite-change', sync);
    return () => { active = false; window.removeEventListener('sts-favorite-change', sync); };
  }, [tourId, isAuthenticated, user?.id, user?.roleCode]);

  const toggle = async () => {
    if (!isAuthenticated) { navigate('/auth'); return; }
    if (user?.roleCode !== 'CUSTOMER' || loading) return;
    setLoading(true); setError('');
    try {
      const result = favorite ? await removeFavorite(tourId) : await addFavorite(tourId);
      setFavorite(result.favorite);
      window.dispatchEvent(new CustomEvent('sts-favorite-change', { detail: { id: tourId, favorite: result.favorite } }));
    } catch { setError('Không thể cập nhật yêu thích. Vui lòng thử lại.'); }
    finally { setLoading(false); }
  };
  if (isAuthenticated && user?.roleCode !== 'CUSTOMER') return null;
  return <span className="favorite-control"><button type="button" className="favorite-button" onClick={toggle} disabled={loading || !tourId} aria-pressed={favorite} aria-label={favorite ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'} title={favorite ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}><Heart size={19} fill={favorite ? 'currentColor' : 'none'} /></button>{error && <span className="favorite-error" role="alert">{error}</span>}</span>;
}

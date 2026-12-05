import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listFavorites } from '../../api/favorites.api';
import TourCard from '../../components/tours/TourCard';
import FavoriteButton from '../../components/customer/FavoriteButton';

export default function FavoritesPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    try { setItems(await listFavorites()); setError(''); }
    catch { setError('Không thể tải danh sách yêu thích.'); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    listFavorites().then((data) => { if (active) setItems(data); })
      .catch(() => { if (active) setError('Không thể tải danh sách yêu thích.'); })
      .finally(() => { if (active) setLoading(false); });
    const sync = () => load();
    window.addEventListener('sts-favorite-change', sync);
    return () => { active = false; window.removeEventListener('sts-favorite-change', sync); };
  }, [load]);
  return <main className="page-container"><h1>Tour yêu thích</h1>
    {loading ? <p role="status">Đang tải danh sách yêu thích...</p> : error ? <div role="alert">{error} <button type="button" onClick={load}>Thử lại</button></div> : items.length === 0 ? <p>Chưa có tour yêu thích. <Link to="/explore">Khám phá tour</Link></p> :
      <div className="favorites-list">{items.map((tour) => tour.tourStatus === 'PUBLISHED' && tour.companyStatus === 'ACTIVE' ? <TourCard key={tour.id} tour={tour} /> : <article className="favorite-unavailable" key={tour.id}><h2>{tour.title}</h2><p>Tour hiện không còn công khai.</p><FavoriteButton tourId={tour.id} /></article>)}</div>}
  </main>;
}

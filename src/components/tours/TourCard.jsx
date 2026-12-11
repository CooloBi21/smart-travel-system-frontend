import { Link } from 'react-router-dom';
import { MapPin, Clock3, ArrowRight, Sparkles, Building2 } from 'lucide-react';
import './tour-card.css';
import FavoriteButton from '../customer/FavoriteButton';

import useTravelStyles from '../../hooks/useTravelStyles';

export default function TourCard({ tour, variant = 'grid' }) {
  const { label: styleLabel } = useTravelStyles();
  const {
    companySlug,
    slug,
    title,
    description,
    durationDays,
    travelStyle,
    destinationName,
    categoryCode,
    minPrice,
    companyName,
    primaryImageUrl,
  } = tour;
  const detailUrl = `/tours/${companySlug}/${slug}`;

  return (
    <article className={`tour-card tour-card-${variant}`}>
      <div className="tour-card-image">
        {primaryImageUrl ? (
          <img
            src={primaryImageUrl}
            alt={title ? `Ảnh tour ${title}` : 'Ảnh tour'}
            onError={(event) => {
              event.currentTarget.hidden = true;
              event.currentTarget.nextElementSibling.hidden = false;
            }}
          />
        ) : null}
        <div className="tour-card-placeholder" hidden={Boolean(primaryImageUrl)}>
          <MapPin size={34} strokeWidth={1.6} />
          <span>{destinationName || 'Điểm đến'}</span>
        </div>
        {travelStyle && <span className="tour-card-badge"><Sparkles size={13} />{styleLabel(travelStyle)}</span>}
      </div>

      <div className="tour-card-content">
        <FavoriteButton tourId={tour.id} />
        <div className="tour-card-overline">
          <span className="tour-card-category">{categoryCode || 'TOUR'}</span>
          {companyName && <span className="tour-card-company"><Building2 size={13} />{companyName}</span>}
        </div>
        <h3>{title}</h3>
        <p className="tour-card-description">
          {description || 'Khám phá hành trình du lịch được tuyển chọn trên Smart Travel.'}
        </p>
        <div className="tour-card-meta">
          {destinationName && <span><MapPin size={15} />{destinationName}</span>}
          {durationDays && <span><Clock3 size={15} />{durationDays} ngày</span>}
        </div>
        <div className="tour-card-footer">
          <div className="tour-card-price">
            <small>Giá từ</small>
            <strong>{minPrice ? `${Number(minPrice).toLocaleString('vi-VN')} đ` : 'Liên hệ'}</strong>
          </div>
          <Link to={detailUrl} className="tour-card-link" aria-label={`Xem chi tiết ${title}`}>
            Xem chi tiết <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </article>
  );
}

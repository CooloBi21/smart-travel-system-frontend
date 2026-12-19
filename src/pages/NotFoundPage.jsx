import { Link } from 'react-router-dom';
import { ArrowLeft, Compass } from 'lucide-react';
import './not-found-page.css';

export default function NotFoundPage() {
  return (
    <main className="not-found-page">
      <div className="not-found-mark" aria-hidden="true"><Compass size={28} /></div>
      <p className="not-found-code">404 · KHÔNG TÌM THẤY TRANG</p>
      <h1>Hình như bạn đã rẽ nhầm đường</h1>
      <p className="not-found-copy">Địa chỉ này không tồn tại hoặc đã được thay đổi.</p>
      <div className="not-found-actions">
        <Link className="primary-button" to="/explore"><Compass size={17} />Khám phá tour</Link>
        <Link className="secondary-button" to="/"><ArrowLeft size={17} />Về trang chủ</Link>
      </div>
    </main>
  );
}

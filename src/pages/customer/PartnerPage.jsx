import { useEffect, useState } from 'react';
import {
  Link,
  useLocation,
} from 'react-router-dom';

import {
  Building2,
  BarChart3,
  CalendarCheck,
  CheckCircle2,
} from 'lucide-react';

import { useAuth } from '../../context/useAuth';

import {
  getMyPartnerApplication,
  partnerError,
} from '../../api/partners.api';

import PartnerApplicationForm from '../auth/PartnerApplicationForm';

import '../auth/auth-page.css';
import './partner-page.css';

const labels = {
  PENDING: 'Chờ xét duyệt',
  APPROVED: 'Đã được chấp thuận',
  NEED_INFO: 'Cần bổ sung thông tin',
  REJECTED: 'Chưa được chấp thuận',
  ACTIVATED: 'Đã kích hoạt',
};

const statusMessages = {
  PENDING:
    'Chúng tôi đang xem xét hồ sơ và sẽ thông báo kết quả qua chuông thông báo và email đã đăng ký.',

  APPROVED:
    'Hồ sơ hợp tác của bạn đã được chấp thuận. Bạn có thể kích hoạt quyền doanh nghiệp ngay bằng tài khoản hiện tại.',

  NEED_INFO:
    'Vui lòng bổ sung thông tin theo nội dung phản hồi bên dưới và gửi lại hồ sơ.',

  REJECTED:
    'Rất tiếc, hồ sơ của bạn chưa được chấp thuận. Bạn có thể xem phản hồi và gửi lại hồ sơ.',

  ACTIVATED:
    'Tài khoản doanh nghiệp đã được kích hoạt thành công.',
};

function ApplicationPanel({ user }) {
  const [state, setState] = useState({
    loading: true,
    application: null,
    error: '',
  });

  const [submitted, setSubmitted] = useState(false);
  const [refreshVersion, setRefreshVersion] = useState(0);

  useEffect(() => {
    let cancelled = false;

    getMyPartnerApplication()
      .then((application) => {
        if (!cancelled) {
          setState({
            loading: false,
            application,
            error: '',
          });
        }
      })
      .catch((error) => {
        if (!cancelled) {
          setState({
            loading: false,
            application: null,
            error: partnerError(error),
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [refreshVersion]);

  const refresh = () => {
    setState({ loading: true, application: null, error: '' });
    setSubmitted(false);
    setRefreshVersion((version) => version + 1);
  };

  const handleSubmitted = (application) => {
    setState({
      loading: false,
      application,
      error: '',
    });

    setSubmitted(true);
  };

  if (state.loading) {
    return (
      <p role="status">
        Đang tải thông tin hồ sơ…
      </p>
    );
  }

  if (state.error) {
    return (
      <p
        role="alert"
        className="auth-message error"
      >
        {state.error}
        <button type="button" className="auth-switch" onClick={refresh}>
          Thử lại
        </button>
      </p>
    );
  }

  const application = state.application;

  const canSubmit =
    !application ||
    ['NEED_INFO', 'REJECTED'].includes(
      application.status,
    );

  return (
    <>
      {application && (
        <div
          className="sts-partner-status"
          role="status"
        >
          {submitted &&
          application.status === 'PENDING' ? (
            <>
              <CheckCircle2 size={28} />

              <h3>Gửi hồ sơ thành công!</h3>

              <p>
                Cảm ơn bạn đã quan tâm đến việc
                hợp tác cùng Smart Travel System.
              </p>
            </>
          ) : (
            <h3>Thông tin hồ sơ hợp tác</h3>
          )}

          <p>
            <strong>Doanh nghiệp:</strong>{' '}
            {application.company_name}
          </p>

          <p>
            <strong>Trạng thái:</strong>{' '}
            {labels[application.status] ||
              'Đang cập nhật'}
          </p>

          <p>
            {statusMessages[application.status] ||
              'Vui lòng liên hệ STS để biết thêm chi tiết.'}
          </p>

          {application.review_note && (
            <p>
              <strong>Phản hồi từ STS:</strong>{' '}
              {application.review_note}
            </p>
          )}
        </div>
      )}

      {application?.status === 'APPROVED' && (
        <Link className="sts-partner-button" to="/partner-activate">
          Kích hoạt tài khoản doanh nghiệp
        </Link>
      )}

      {application && !canSubmit && (
        <button type="button" className="auth-switch" onClick={refresh}>
          Cập nhật trạng thái hồ sơ
        </button>
      )}

      {canSubmit && (
        <>
          {application && <h3>Cập nhật hồ sơ doanh nghiệp</h3>}
          {!application && (
            <>
                <p>
                  Sử dụng tài khoản hiện tại để đăng ký
                  trở thành đối tác kinh doanh tour
                  trên Smart Travel System.
                </p>

                <p>
                  Sau khi hồ sơ được chấp thuận và
                  tài khoản được kích hoạt, bạn có thể
                  truy cập khu vực quản lý doanh nghiệp.
                  Tài khoản sẽ không còn sử dụng được
                  các chức năng đặt tour dành riêng
                  cho khách hàng.
                </p>

            </>
          )}
          <PartnerApplicationForm
            key={application?.id || 'new'}
            email={user.email}
            application={application}
            onSubmitted={handleSubmitted}
          />
        </>
      )}
    </>
  );
}

export default function PartnerPage() {
  const {
    user,
    isAuthenticated,
    loading,
  } = useAuth();

  const location = useLocation();

  return (
    <main className="sts-partner-page">
      <section className="sts-partner-intro">
        <Building2 size={32} />

        <h1>
          Cùng STS đưa tour của bạn
          đến nhiều khách hàng hơn
        </h1>

        <p>
          Trở thành đối tác phân phối tour
          trên Smart Travel System.
        </p>

        <ul>
          <li>
            <CalendarCheck size={20} />
            Quản lý tour, lịch khởi hành
            và đơn đặt tour
          </li>

          <li>
            <BarChart3 size={20} />
            Theo dõi hoạt động kinh doanh
            và dự báo nhu cầu du lịch
          </li>

          <li>
            <Building2 size={20} />
            Kết nối và nhận hỗ trợ từ STS
          </li>
        </ul>
      </section>

      <section className="sts-partner-panel">
        <h2>Hợp tác với STS</h2>

        {loading ? (
          <p role="status">Đang xác thực…</p>
        ) : !isAuthenticated ? (
          <>
            <p>
              Đăng nhập hoặc tạo tài khoản STS
              để gửi hồ sơ đăng ký hợp tác.
            </p>

            <Link
              className="sts-partner-button"
              to="/auth"
              state={{ from: location }}
            >
              Đăng nhập / Đăng ký
            </Link>
          </>
        ) : user?.roleCode === 'COMPANY_ADMIN' ? (
          <>
            <p>
              Bạn đã là đối tác của
              Smart Travel System.
              Hãy truy cập khu vực doanh nghiệp
              để quản lý hoạt động kinh doanh.
            </p>

            <Link
              className="sts-partner-button"
              to="/company"
            >
              Quản trị doanh nghiệp
            </Link>
          </>
        ) : user?.roleCode === 'PLATFORM_ADMIN' ? (
          <>
            <p>
              Bạn có thể tiếp nhận, xem xét
              và xử lý các hồ sơ đăng ký hợp tác.
            </p>

            <Link
              className="sts-partner-button"
              to="/platform/partner-applications"
            >
              Xét duyệt đối tác
            </Link>
          </>
        ) : (
          <ApplicationPanel
            key={`${user.id}:${location.key}`}
            user={user}
          />
        )}
      </section>
    </main>
  );
}
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Bot,
  ChevronDown,
  Clock3,
  LoaderCircle,
  MapPin,
  Send,
  X,
} from 'lucide-react';

import { sendChatbotMessageApi } from '../../api/chatbot.api';
import './chatbot-widget.css';

function formatTourDate(value) {
  if (typeof value !== 'string') return 'Chưa có ngày';
  const dateOnly = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const date = dateOnly
    ? new Date(Date.UTC(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3]), 12))
    : new Date(value);
  if (Number.isNaN(date.getTime())) return 'Chưa có ngày';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    timeZone: dateOnly ? 'UTC' : 'Asia/Ho_Chi_Minh',
  }).format(date);
}

function isInternalTourUrl(value) {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\');
}

function getStructuredTours(item) {
  if (!Array.isArray(item.recommendations)) return [];
  return item.recommendations.filter((tour) => tour && typeof tour.title === 'string' && tour.title.trim());
}

function isDetailsQuestion(value) {
  if (typeof value !== 'string') return false;
  const normalized = value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  return ['lich trinh', 'ngay thu nhat', 'ngay 1', 'dich vu', 'bao gom', 'khong bao gom', 'chi phi khong bao gom', 'phuong tien', 'huong dan vien', 've tham quan', 'an uong', 'luu tru', 'khach san']
    .some((term) => normalized.includes(term));
}

function getTourUrl(tour) {
  if (isInternalTourUrl(tour.tourUrl)) return tour.tourUrl;
  if (typeof tour.companySlug !== 'string' || typeof tour.slug !== 'string') return null;
  return `/tours/${encodeURIComponent(tour.companySlug)}/${encodeURIComponent(tour.slug)}`;
}

function formatVnd(value) {
  if (value === null || value === undefined || value === '') return 'Chưa có giá';
  const amount = Number(value);
  if (!Number.isFinite(amount) || amount < 0) return 'Chưa có giá';
  return `${new Intl.NumberFormat('vi-VN').format(amount)} đ`;
}

function getResultsIntro(item, count, asksAboutDetails) {
  if (asksAboutDetails) return 'Lịch trình và dịch vụ chi tiết được trình bày tại trang tour.';

  const filters = item.appliedFilters;
  const minimum = filters?.budgetMin !== null && filters?.budgetMin !== undefined && filters?.budgetMin !== '' && Number.isFinite(Number(filters.budgetMin))
    ? Number(filters.budgetMin)
    : null;
  const maximum = filters?.budgetMax !== null && filters?.budgetMax !== undefined && filters?.budgetMax !== '' && Number.isFinite(Number(filters.budgetMax))
    ? Number(filters.budgetMax)
    : null;
  if (!filters || filters.budgetNeedsClarification || filters.budgetWasGroup || (minimum === null && maximum === null)) {
    return `Mình tìm được ${count} tour phù hợp với tiêu chí bạn đưa ra.`;
  }

  const budget = minimum !== null && maximum !== null
    ? `trong khoảng ${formatVnd(minimum)}–${formatVnd(maximum)}`
    : maximum !== null
      ? `tối đa ${formatVnd(maximum)}`
      : `từ ${formatVnd(minimum)}`;
  return `Mình tìm được ${count} tour phù hợp với ngân sách ${budget}/người.`;
}

function renderMessageText(value) {
  const blocks = String(value || '').split(/\n\s*\n/).filter(Boolean);

  return blocks.map((block, index) => {
    const lines = block.split('\n').map((line) => line.trim()).filter(Boolean);
    const listItems = lines.map((line) => line.match(/^(?:[-*•]|\d+[.)])\s+(.+)$/)?.[1]);

    if (lines.length > 1 && listItems.every(Boolean)) {
      return <ul key={index}>{listItems.map((line, itemIndex) => <li key={itemIndex}>{line}</li>)}</ul>;
    }

    return <p key={index}>{lines.map((line, lineIndex) => <span key={lineIndex}>{lineIndex > 0 && <br />}{line}</span>)}</p>;
  });
}

export default function ChatbotWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [message, setMessage] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Xin chào! Tôi có thể hỗ trợ bạn tìm kiếm và lựa chọn tour du lịch phù hợp.',
    },
  ]);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [isOpen, messages, isSending, error]);

  useEffect(() => {
    if (isOpen) {
      textareaRef.current?.focus();
    }
  }, [isOpen]);

  const closeChat = () => setIsOpen(false);

  const handleSubmit = async (event) => {
    event.preventDefault();

    const trimmedMessage = message.trim();

    if (!trimmedMessage || isSending) {
      return;
    }

    const customerMessage = {
      id: `customer-${Date.now()}`,
      sender: 'customer',
      text: trimmedMessage,
    };

    setMessages((currentMessages) => [
      ...currentMessages,
      customerMessage,
    ]);

    setMessage('');
    setError('');
    setIsSending(true);

    try {
      const response = await sendChatbotMessageApi(
        trimmedMessage,
        sessionId,
      );

      if (response.sessionId !== undefined) {
        setSessionId(response.sessionId);
      }

      setMessages((currentMessages) => [
        ...currentMessages,
        {
          id: `assistant-${Date.now()}`,
          sender: 'assistant',
          text: response.message,
          recommendations: Array.isArray(response.recommendations) ? response.recommendations : [],
          appliedFilters: response.appliedFilters || null,
          question: trimmedMessage,
        },
      ]);
    } catch (requestError) {
      const errorMessage =
        requestError?.response?.data?.message ||
        'Không thể kết nối với trợ lý du lịch. Vui lòng thử lại.';

      setError(errorMessage);
    } finally {
      setIsSending(false);
    }
  };

  const handleInputKeyDown = (event) => {
    if (
      event.key === 'Enter' &&
      !event.shiftKey &&
      !event.nativeEvent.isComposing
    ) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  const handleWidgetKeyDown = (event) => {
    if (event.key === 'Escape') {
      closeChat();
    }
  };

  return (
    <>
      {isOpen && (
        <section
          id="chatbot-widget"
          className="chatbot-widget"
          role="dialog"
          aria-labelledby="chatbot-widget-title"
          aria-modal="false"
          onKeyDown={handleWidgetKeyDown}
        >
          <header className="chatbot-widget__header">
            <div className="chatbot-widget__title">
              <div className="chatbot-widget__icon">
                <Bot size={20} />
              </div>

              <div>
                <strong id="chatbot-widget-title">
                  Trợ lý du lịch
                </strong>
                <span>Smart Travel System</span>
              </div>
            </div>

            <button
              type="button"
              className="chatbot-widget__close"
              onClick={closeChat}
              aria-label="Đóng chatbot"
            >
              <X size={18} />
            </button>
          </header>

          <div
            className="chatbot-widget__messages"
            role="log"
            aria-live="polite"
            aria-relevant="additions text"
            aria-label="Hội thoại với trợ lý du lịch"
          >
            {messages.map((item) => (
              (() => {
                const structuredTours = item.sender === 'assistant' ? getStructuredTours(item) : [];
                const asksAboutDetails = isDetailsQuestion(item.question);

                return <div
                key={item.id}
                className={structuredTours.length > 0 ? 'chatbot-results' : `chatbot-message chatbot-message--${item.sender}`}
              >
                {structuredTours.length > 0 ? (
                  <>
                    <p className="chatbot-recommendations-intro">{getResultsIntro(item, structuredTours.length, asksAboutDetails)}</p>
                    <div className="chatbot-tour-list">
                      {structuredTours.map((tour, index) => {
                        const departures = Array.isArray(tour.departures) ? tour.departures : [];
                        const tourUrl = getTourUrl(tour);
                        const duration = tour.durationDays !== null && tour.durationDays !== undefined && tour.durationDays !== '' && Number.isFinite(Number(tour.durationDays))
                          ? `${Number(tour.durationDays)} ngày`
                          : null;
                        const departurePrices = departures
                          .map((departure) => Number(departure.pricePerPerson))
                          .filter(Number.isFinite);
                        const hasPriceRange = new Set(departurePrices).size > 1;
                        return <article className="chatbot-tour-card" key={tour.tourId ?? `${tour.title}-${index}`}>
                          <div className="chatbot-tour-card__top">
                            <div className="chatbot-tour-card__heading">
                              <h3>{tour.title}</h3>
                              <div className="chatbot-tour-card__meta">
                                {tour.destinationName && <span><MapPin size={15} aria-hidden="true" />{tour.destinationName}</span>}
                                {duration && <span><Clock3 size={15} aria-hidden="true" />{duration}</span>}
                              </div>
                            </div>
                            <p className="chatbot-tour-card__price">{hasPriceRange && <span className="chatbot-tour-card__from">Từ </span>}<strong>{formatVnd(tour.minPrice)}</strong><span className="chatbot-tour-card__per-person">/người</span></p>
                          </div>
                          <div className="chatbot-tour-card__schedule">
                            <strong className="chatbot-tour-card__schedule-title">Lịch khởi hành</strong>
                            {departures.length > 0 ? <ul className="chatbot-tour-card__departures">
                              {departures.map((departure, departureIndex) => <li key={departure.departureId ?? `${departure.departureDate}-${departureIndex}`}>
                                <span>{formatTourDate(departure.departureDate)}</span>
                                <span>{formatVnd(departure.pricePerPerson)}</span>
                                <span className="chatbot-tour-card__seats">{departure.availableSeats !== null && departure.availableSeats !== undefined && departure.availableSeats !== '' && Number.isFinite(Number(departure.availableSeats)) ? `Còn ${Number(departure.availableSeats)} chỗ` : 'Chưa rõ số chỗ'}</span>
                              </li>)}
                            </ul> : <p className="chatbot-tour-card__muted">Chưa có lịch khởi hành.</p>}
                          </div>
                          {tourUrl && <Link className="chatbot-tour-card__link" to={tourUrl}>Xem chi tiết tour <ArrowRight size={18} aria-hidden="true" /></Link>}
                        </article>;
                      })}
                    </div>
                  </>
                ) : <div className="chatbot-message__text">{renderMessageText(item.text)}</div>}
              </div>
              })()
            ))}

            {isSending && (
              <div
                className="chatbot-message chatbot-message--assistant chatbot-message--typing"
                role="status"
              >
                <LoaderCircle size={16} className="chatbot-widget__spinner" />
                Đang tìm thông tin phù hợp...
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {error && (
            <div className="chatbot-widget__error" role="alert">
              {error}
            </div>
          )}

          <form
            className="chatbot-widget__form"
            onSubmit={handleSubmit}
          >
            <label className="chatbot-widget__input-label">
              <span className="sr-only">Tin nhắn</span>
              <textarea
                ref={textareaRef}
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={handleInputKeyDown}
                placeholder="Bạn muốn tìm tour như thế nào?"
                maxLength={2000}
                rows={2}
                disabled={isSending}
              />
            </label>

            <button
              type="submit"
              disabled={!message.trim() || isSending}
              aria-label="Gửi tin nhắn"
              title="Gửi tin nhắn"
            >
              <Send size={18} />
            </button>
          </form>
          <div className="chatbot-widget__hint">
            Enter để gửi · Shift+Enter để xuống dòng
          </div>
        </section>
      )}

      <button
        type="button"
        className={`chatbot-widget__launcher ${
          isOpen ? 'chatbot-widget__launcher--open' : ''
        }`}
        onClick={() => setIsOpen((current) => !current)}
        aria-label={isOpen ? 'Đóng trợ lý du lịch' : 'Mở trợ lý du lịch'}
        aria-expanded={isOpen}
        aria-controls="chatbot-widget"
      >
        {isOpen ? <ChevronDown size={24} /> : <Bot size={24} />}
      </button>
    </>
  );
}

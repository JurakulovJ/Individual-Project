import React, { useState, useRef, useEffect } from 'react';
import {
  Sparkles,
  Send,
  ChevronRight,
  Plane,
  BedDouble,
  Bus,
  Star,
  Calendar,
  Users,
  RotateCcw,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  Plus,
  Heart,
  Utensils,
  MapPin,
} from 'lucide-react';
import {
  extractConstraints,
  generateItinerary,
  quickGenerateItinerary,
} from '../../services/api';

const SUGGESTED_PROMPTS = [
  {
    label: 'Бали • 7 ночей • Вилла 5★ с завтраком',
    prompt:
      'Собери тур на Бали на 7 ночей в марте для 2 взрослых: отель или вилла 5★ с завтраком, перелёт и трансфер, бюджет до 4500 $',
    city: 'Бали, Индонезия',
    shortCity: 'Бали',
  },
  {
    label: 'Стамбул • 5 ночей • Центр и Босфор',
    prompt:
      'Тур в Стамбул на 5 ночей для 2 взрослых, отель 5★ в центре с бесплатной отменой, прямой перелёт и трансфер из аэропорта',
    city: 'Стамбул, Турция',
    shortCity: 'Стамбул',
  },
  {
    label: 'Дубай • Всё включено • Прямой рейс',
    prompt:
      'Тур в Дубай на 7 ночей для 2 взрослых, отель 5★ Всё включено на первой линии, прямой рейс и индивидуальный трансфер',
    city: 'Дубай, ОАЭ',
    shortCity: 'Дубай',
  },
  {
    label: 'Нью-Йорк • 7 ночей • Манхэттен 5★',
    prompt:
      'Хочу в Нью-Йорк на 7 ночей в ноябре для 2 взрослых, отель 5★ в Манхэттене с бесплатной отменой и прямой перелёт',
    city: 'Нью-Йорк, США',
    shortCity: 'Нью-Йорк',
  },
];

const HOTEL_THUMBNAILS = [
  'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=600&q=80',
  'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=600&q=80',
];

export default function AITourBuilderPage({
  searchParams,
  onBackToSearch,
  onBookTourBundle,
  onOpenHotelResults,
}) {
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [errorState, setErrorState] = useState(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState('');
  const [selectedTour, setSelectedTour] = useState(null);
  const [favoriteBundles, setFavoriteBundles] = useState({});

  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, errorState]);

  const sendChatPrompt = async (rawPrompt) => {
    const cleanPrompt = (rawPrompt || '').trim();
    if (!cleanPrompt || isTyping) return;

    const userMsg = {
      id: `usr-${Date.now()}`,
      role: 'user',
      text: cleanPrompt,
      timestamp: new Date().toLocaleTimeString('ru-RU', {
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setErrorState(null);
    setLastFailedPrompt(cleanPrompt);
    setIsTyping(true);

    try {
      let generated = null;
      try {
        const extracted = await extractConstraints(cleanPrompt);
        generated = await generateItinerary(extracted);
      } catch {
        generated = await quickGenerateItinerary(cleanPrompt);
      }

      const bundles = generated?.recommended_bundles || [];
      if (bundles.length === 0) {
        throw new Error('Не удалось сформировать варианты тура.');
      }

      const destCity =
        generated?.destination ||
        searchParams?.selectedCityShort ||
        'Бали';

      const assistantMsg = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: `Подобрал ${bundles.length} готовых варианта тура (${destCity}, ${
          searchParams?.checkIn || '3 мар 2027'
        } — ${searchParams?.checkOut || '10 мар 2027'}, ${
          (searchParams?.adults || 2) + (searchParams?.children || 0)
        } гостей). Вы можете выбрать любой пакет ниже или уточнить бюджет и пожелания в чате.`,
        destination: destCity,
        bundles,
        days: generated?.days || [],
        timestamp: new Date().toLocaleTimeString('ru-RU', {
          hour: '2-digit',
          minute: '2-digit',
        }),
      };

      setMessages((prev) => [...prev, assistantMsg]);
      // Automatically update assembled tour summary with the optimal first option
      setSelectedTour({
        destination: destCity,
        checkIn: searchParams?.checkIn || '3 мар 2027',
        checkOut: searchParams?.checkOut || '10 мар 2027',
        guests: (searchParams?.adults || 2) + (searchParams?.children || 0),
        bundle: bundles[0],
      });
    } catch {
      setErrorState(
        'Не удалось получить ответ от AI-сервиса. Проверьте подключение и повторите попытку.'
      );
    } finally {
      setIsTyping(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    sendChatPrompt(inputText);
  };

  const handleResetChat = () => {
    setMessages([]);
    setSelectedTour(null);
    setErrorState(null);
    setInputText('');
  };

  const toggleFav = (bundleId) => {
    setFavoriteBundles((prev) => ({ ...prev, [bundleId]: !prev[bundleId] }));
  };

  return (
    <div className="min-h-[calc(100vh-60px)] bg-[#f4f4f4] text-[#2d3137] py-3.5 px-3 sm:px-5">
      <div className="max-w-[1320px] mx-auto space-y-3">
        {/* ================================================================= */}
        {/* 1. TOP BREADCRUMB & NEW CHAT HEADER                               */}
        {/* ================================================================= */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <nav
            aria-label="Breadcrumb"
            className="flex items-center gap-1.5 text-[14px]"
          >
            <button
              type="button"
              onClick={onBackToSearch}
              className="text-[#4086e4] hover:underline font-normal cursor-pointer"
            >
              Главная
            </button>
            <ChevronRight className="w-4 h-4 text-[#868686] stroke-[1.8]" />
            <span className="text-[#2d3137] font-medium inline-flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <span>Собрать тур с AI</span>
            </span>
          </nav>

          <div className="flex items-center gap-2">
            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleResetChat}
                className="h-[34px] px-3 rounded-[8px] bg-white hover:bg-[#e5e5e5] rh-card-shadow text-[13px] font-medium text-[#2d3137] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Новый чат</span>
              </button>
            )}
            <button
              type="button"
              onClick={onBackToSearch}
              className="h-[34px] px-3 rounded-[8px] bg-[#e5e5e5] hover:bg-[#c7c7c7] text-[13px] font-medium text-[#2d3137] transition-colors cursor-pointer"
            >
              К обычному поиску
            </button>
          </div>
        </div>

        {/* ================================================================= */}
        {/* 2. TWO-COLUMN CHAT-FIRST LAYOUT + LIVE TOUR SUMMARY SIDEBAR       */}
        {/* ================================================================= */}
        <div className="flex flex-col xl:flex-row items-start gap-4">
          {/* LEFT / MAIN COLUMN: CHAT THREAD + INPUT BAR (`flex-1 min-w-0`) */}
          <div className="flex-1 min-w-0 w-full flex flex-col bg-white rounded-[14px] rh-card-shadow overflow-hidden min-h-[640px] max-h-[calc(100vh-140px)]">
            {/* Compact Chat Top Header */}
            <div className="px-5 py-3.5 border-b border-[#f4f4f4] flex items-center justify-between gap-3 bg-white shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-[10px] bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 text-white flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div>
                  <h1 className="text-[16px] font-bold text-[#2d3137] leading-tight">
                    AI-консьерж по сборке тура
                  </h1>
                  <p className="text-[12.5px] text-[#868686] leading-tight mt-0.5">
                    Перелёт + отель + трансфер в одном диалоге под ваш бюджет
                  </p>
                </div>
              </div>

              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#fdf3dc] text-[#2d3137] text-[12px] font-medium">
                <span className="w-2 h-2 rounded-full bg-[#23A916]" />
                Онлайн-подбор
              </span>
            </div>

            {/* Scrollable Chat Thread */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-[#f4f4f4]/60">
              {/* EMPTY STATE (No messages yet) */}
              {messages.length === 0 && !isTyping && (
                <div className="bg-white rounded-[14px] p-6 rh-card-shadow max-w-[740px] mx-auto my-4 space-y-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-[10px] bg-[#fdf3dc] flex items-center justify-center shrink-0">
                      <Sparkles className="w-5 h-5 text-[#2d3137]" />
                    </div>
                    <div>
                      <h2 className="text-[18px] font-bold text-[#2d3137]">
                        Какой тур соберём сегодня?
                      </h2>
                      <p className="text-[13.5px] text-[#868686] mt-1 leading-relaxed">
                        Напишите направление, даты, бюджет или пожелания к отелю
                        — я сразу соберу готовые связки из перелёта, отеля и
                        трансфера с прямыми тарифами.
                      </p>
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <div className="text-[12px] font-semibold uppercase tracking-wide text-[#868686]">
                      Популярные сценарии
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {SUGGESTED_PROMPTS.map((item) => (
                        <button
                          key={item.label}
                          type="button"
                          onClick={() => sendChatPrompt(item.prompt)}
                          className="text-left p-3 rounded-[10px] bg-[#f4f4f4] hover:bg-[#fdf3dc] text-[13px] font-medium text-[#2d3137] transition-colors flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span>{item.label}</span>
                          <ChevronRight className="w-4 h-4 text-[#868686] shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* MESSAGE THREAD */}
              {messages.map((msg) => {
                if (msg.role === 'user') {
                  return (
                    <div key={msg.id} className="flex justify-end">
                      <div className="max-w-[82%] sm:max-w-[70%] bg-[#fdf3dc] text-[#2d3137] rounded-[12px] rounded-br-[4px] px-4 py-2.5 rh-card-shadow">
                        <p className="text-[14px] leading-relaxed">
                          {msg.text}
                        </p>
                        <div className="text-[11px] text-[#868686] text-right mt-1">
                          {msg.timestamp}
                        </div>
                      </div>
                    </div>
                  );
                }

                /* RICH AI REPLY WITH INLINE HOTEL / ROUTE / PRICE CARDS */
                return (
                  <div key={msg.id} className="space-y-3">
                    {/* Concierge Intro Bubble */}
                    <div className="flex items-start gap-2.5 max-w-[92%]">
                      <div className="w-8 h-8 rounded-[8px] bg-gradient-to-r from-violet-600 to-indigo-600 text-white flex items-center justify-center shrink-0 mt-0.5">
                        <Sparkles className="w-4 h-4" />
                      </div>
                      <div className="bg-white rounded-[12px] rounded-tl-[4px] px-4 py-3 rh-card-shadow">
                        <p className="text-[14px] text-[#2d3137] leading-relaxed">
                          {msg.text}
                        </p>
                      </div>
                    </div>

                    {/* Inline Tour Cards (Reusing HotelResultsView Card Design System) */}
                    <div className="space-y-3 pl-0 sm:pl-10">
                      {msg.bundles.map((bundle, bIdx) => {
                        const isSelected =
                          selectedTour?.bundle?.id === bundle.id;
                        const isFav = favoriteBundles[bundle.id];
                        const ratingLabel = bIdx === 0 ? '9,4' : '9,0';
                        const imgUrl =
                          HOTEL_THUMBNAILS[bIdx % HOTEL_THUMBNAILS.length];
                        const totalFormatted = Number(
                          bundle.total_price || 3670
                        ).toLocaleString('ru-RU');

                        return (
                          <div
                            key={bundle.id}
                            className={`bg-white rounded-[14px] overflow-hidden flex flex-col md:flex-row rh-card-shadow rh-card-shadow-hover transition-all ${
                              isSelected ? 'ring-2 ring-[#fddd55]' : ''
                            }`}
                          >
                            {/* Left Hotel Thumbnail (matches HotelResultsView) */}
                            <div className="w-full md:w-[220px] h-[185px] md:h-auto bg-[#e5e5e5] relative shrink-0 overflow-hidden">
                              <img
                                src={imgUrl}
                                alt={bundle.hotel?.name || bundle.title}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => toggleFav(bundle.id)}
                                className="absolute top-2.5 left-2.5 w-8 h-8 rounded-full bg-white/95 flex items-center justify-center shadow-sm cursor-pointer"
                              >
                                <Heart
                                  className={`w-4 h-4 ${
                                    isFav
                                      ? 'text-[#ce2121] fill-current'
                                      : 'text-[#2d3137]'
                                  }`}
                                />
                              </button>
                              <div className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-full bg-white/95 shadow-sm flex items-center gap-1 text-[11.5px] font-medium text-[#2d3137]">
                                <span>до {bundle.loyalty_points || 112}</span>
                                <span className="w-3.5 h-3.5 rounded-full bg-[#4086e4] text-white text-[9px] font-bold flex items-center justify-center">
                                  P
                                </span>
                              </div>
                            </div>

                            {/* Right Content Block */}
                            <div className="flex-1 min-w-0 px-4 py-3 flex flex-col justify-between">
                              {/* Top Header Row: Stars + Hotel Title (#4086e4) + Green Rating Ribbon */}
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                                    <div className="flex items-center gap-[2px]">
                                      {Array.from({
                                        length: bundle.hotel?.stars || 5,
                                      }).map((_, sIdx) => (
                                        <Star
                                          key={sIdx}
                                          className="w-[12px] h-[12px] text-[#F5A623] fill-current"
                                        />
                                      ))}
                                    </div>
                                    <span className="px-2 py-0.5 rounded bg-[#f4f4f4] text-[11px] font-medium text-[#2d3137]">
                                      {bundle.badge || 'Оптимальный тур'}
                                    </span>
                                  </div>

                                  <h3 className="text-[17px] font-bold text-[#4086e4] leading-tight truncate">
                                    {bundle.hotel?.name || bundle.title}
                                  </h3>

                                  <div className="text-[12.5px] text-[#2d3137] mt-0.5 truncate">
                                    {bundle.hotel?.room} •{' '}
                                    <span className="text-[#1FA614] font-medium">
                                      {bundle.hotel?.perks || 'Завтрак включён'}
                                    </span>
                                  </div>
                                </div>

                                {/* Green Rating Ribbon */}
                                <div
                                  style={{
                                    clipPath:
                                      'polygon(0 0, 100% 0, 100% 100%, 50% 85%, 0 100%)',
                                  }}
                                  className="-mt-3 w-[38px] h-[42px] bg-[#23A916] text-white font-bold text-[15px] flex items-center justify-center pb-1.5 shrink-0 rounded-t-[4px]"
                                >
                                  {ratingLabel}
                                </div>
                              </div>

                              <div className="border-t border-[#f4f4f4] my-2.5" />

                              {/* Bottom 3-Column Dense Route + Inclusions + Price CTA */}
                              <div className="grid grid-cols-12 gap-3 items-end">
                                {/* Col 1: Flight + Transfer */}
                                <div className="col-span-12 sm:col-span-5 space-y-1.5 text-[12.5px] min-w-0">
                                  <div className="flex items-center gap-1.5 text-[#2d3137]">
                                    <Plane className="w-3.5 h-3.5 text-[#4086e4] shrink-0" />
                                    <span className="font-medium truncate">
                                      {bundle.flight?.route} (
                                      {bundle.flight?.carrier})
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[#868686]">
                                    <Bus className="w-3.5 h-3.5 text-[#2d3137] shrink-0" />
                                    <span className="truncate">
                                      {bundle.transfer?.type} —{' '}
                                      {Number(
                                        bundle.transfer?.price || 45
                                      ).toLocaleString('ru-RU')}{' '}
                                      $
                                    </span>
                                  </div>
                                </div>

                                {/* Col 2: Meal & Cancellation */}
                                <div className="col-span-12 sm:col-span-3 space-y-1 text-[12.5px]">
                                  <div className="flex items-center gap-1.5 text-[#1FA614]">
                                    <Utensils className="w-3.5 h-3.5 shrink-0" />
                                    <span className="truncate">
                                      Завтрак вкл.
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1.5 text-[#1FA614]">
                                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                                    <span className="truncate">
                                      Беспл. отмена
                                    </span>
                                  </div>
                                </div>

                                {/* Col 3: Total Price & Select CTA */}
                                <div className="col-span-12 sm:col-span-4 flex flex-col sm:items-end justify-end">
                                  <div className="text-[20px] font-bold text-[#2d3137] leading-none whitespace-nowrap">
                                    {totalFormatted} $
                                  </div>
                                  <div className="text-[11.5px] text-[#868686] mt-0.5 mb-2">
                                    перелёт + отель + трансфер
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setSelectedTour({
                                        destination:
                                          msg.destination || 'Бали',
                                        checkIn:
                                          searchParams?.checkIn || '3 мар 2027',
                                        checkOut:
                                          searchParams?.checkOut ||
                                          '10 мар 2027',
                                        guests:
                                          (searchParams?.adults || 2) +
                                          (searchParams?.children || 0),
                                        bundle,
                                      })
                                    }
                                    className={`w-full sm:w-auto px-3.5 py-2 rounded-[8px] text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                                      isSelected
                                        ? 'bg-[#23A916] text-white'
                                        : 'bg-[#fddd55] hover:bg-[#ffd300] active:bg-[#fdc500] text-[#2d3137]'
                                    }`}
                                  >
                                    {isSelected
                                      ? '✓ Выбран в тур'
                                      : 'Выбрать этот тур'}
                                  </button>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {/* LOADING / TYPING STATE */}
              {isTyping && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-[8px] bg-gradient-to-r from-violet-600 to-indigo-600 text-white flex items-center justify-center shrink-0">
                      <Sparkles className="w-4 h-4 animate-pulse" />
                    </div>
                    <div className="bg-white rounded-[12px] px-4 py-2.5 rh-card-shadow flex items-center gap-2 text-[13.5px] text-[#2d3137]">
                      <span>Подбираю рейсы, отель и трансфер</span>
                      <span className="inline-flex gap-1">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#4086e4] animate-bounce" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#4086e4] animate-bounce [animation-delay:0.15s]" />
                        <span className="w-1.5 h-1.5 rounded-full bg-[#4086e4] animate-bounce [animation-delay:0.3s]" />
                      </span>
                    </div>
                  </div>
                  <div className="sm:pl-10">
                    <div className="bg-white rounded-[14px] h-[155px] rh-card-shadow animate-pulse flex overflow-hidden">
                      <div className="w-[200px] bg-[#e5e5e5] shrink-0 hidden sm:block" />
                      <div className="flex-1 p-4 space-y-3">
                        <div className="h-4 bg-[#e5e5e5] rounded w-1/2" />
                        <div className="h-3 bg-[#f4f4f4] rounded w-2/3" />
                        <div className="h-8 bg-[#f4f4f4] rounded w-1/3 mt-4" />
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* ERROR STATE WITH RETRY */}
              {errorState && (
                <div className="bg-white rounded-[12px] p-4 rh-card-shadow flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 text-[13.5px] text-[#ce2121]">
                    <AlertTriangle className="w-5 h-5 shrink-0" />
                    <span>{errorState}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => sendChatPrompt(lastFailedPrompt)}
                    className="px-4 py-2 rounded-[8px] bg-[#fddd55] hover:bg-[#ffd300] text-[#2d3137] text-[13px] font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Повторить</span>
                  </button>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Suggested Quick Chips + Sticky Chat Input Bar */}
            <div className="bg-white border-t border-[#f4f4f4] p-3.5 sm:px-5 space-y-2.5 shrink-0">
              {messages.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                  {[
                    'Сделать дешевле на 20%',
                    'Только прямой перелёт',
                    'Отель с бесплатной отменой',
                    'Добавить индивидуальный трансфер',
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={isTyping}
                      onClick={() => sendChatPrompt(chip)}
                      className="px-3 py-1 rounded-[8px] bg-[#f4f4f4] hover:bg-[#fdf3dc] text-[12px] font-medium text-[#2d3137] whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleSubmit} className="flex items-center gap-2.5">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder="Напишите куда, на сколько дней и какой бюджет (например: Бали на 7 ночей, отель 5★)..."
                  className="flex-1 h-[44px] px-4 rounded-[10px] bg-[#f4f4f4] focus:bg-white text-[14px] text-[#2d3137] placeholder-[#afafaf] focus:outline-none focus:ring-2 focus:ring-[#fddd55] transition-all"
                />
                <button
                  type="submit"
                  disabled={isTyping || !inputText.trim()}
                  className="h-[44px] px-5 rounded-[10px] bg-[#fddd55] hover:bg-[#ffd300] active:bg-[#fdc500] disabled:opacity-50 text-[#2d3137] text-[14px] font-semibold inline-flex items-center gap-2 transition-colors shrink-0 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  <span className="hidden sm:inline">Отправить</span>
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT SIDEBAR: LIVE ASSEMBLED TOUR SUMMARY (`xl:w-[340px]`) */}
          <aside className="w-full xl:w-[340px] shrink-0 xl:sticky xl:top-[76px] space-y-3">
            <div className="bg-white rounded-[14px] p-4 rh-card-shadow space-y-3.5">
              <div className="flex items-center justify-between">
                <h2 className="text-[16px] font-bold text-[#2d3137]">
                  Собираемый тур
                </h2>
                {selectedTour && (
                  <span className="px-2 py-0.5 rounded bg-[#e8f7ee] text-[#1FA614] text-[11px] font-semibold">
                    Готов к брони
                  </span>
                )}
              </div>

              {!selectedTour ? (
                <div className="rounded-[10px] bg-[#f4f4f4] p-4 text-center space-y-2">
                  <Sparkles className="w-6 h-6 text-[#868686] mx-auto" />
                  <div className="text-[13.5px] font-semibold text-[#2d3137]">
                    Параметры тура появятся здесь
                  </div>
                  <p className="text-[12.5px] text-[#868686] leading-snug">
                    Отправьте запрос в чат — мы автоматически добавим отель,
                    перелёт и трансфер в сводку.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {/* Dates & Guests Pill */}
                  <div className="rounded-[10px] bg-[#fdf3dc] p-3 space-y-1.5 text-[13px]">
                    <div className="flex items-center gap-2 font-bold text-[#2d3137]">
                      <MapPin className="w-4 h-4 text-[#4086e4] shrink-0" />
                      <span>{selectedTour.destination}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[#2d3137]">
                      <Calendar className="w-3.5 h-3.5 text-[#868686] shrink-0" />
                      <span>
                        {selectedTour.checkIn} — {selectedTour.checkOut}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 text-[#868686]">
                      <Users className="w-3.5 h-3.5 shrink-0" />
                      <span>{selectedTour.guests} гостей</span>
                    </div>
                  </div>

                  {/* Assembled Items Breakdown */}
                  <div className="divide-y divide-[#f4f4f4] text-[13px]">
                    {/* Hotel */}
                    <div className="py-2.5 flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <BedDouble className="w-4 h-4 text-[#4086e4] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#2d3137] truncate">
                            {selectedTour.bundle.hotel?.name}
                          </div>
                          <div className="text-[12px] text-[#868686] truncate">
                            {selectedTour.bundle.hotel?.room}
                          </div>
                        </div>
                      </div>
                      <span className="font-bold text-[#2d3137] shrink-0">
                        {Number(
                          selectedTour.bundle.hotel?.price || 0
                        ).toLocaleString('ru-RU')}{' '}
                        $
                      </span>
                    </div>

                    {/* Flight */}
                    <div className="py-2.5 flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <Plane className="w-4 h-4 text-[#4086e4] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#2d3137] truncate">
                            {selectedTour.bundle.flight?.route}
                          </div>
                          <div className="text-[12px] text-[#868686] truncate">
                            {selectedTour.bundle.flight?.carrier}
                          </div>
                        </div>
                      </div>
                      <span className="font-bold text-[#2d3137] shrink-0">
                        {Number(
                          selectedTour.bundle.flight?.price || 0
                        ).toLocaleString('ru-RU')}{' '}
                        $
                      </span>
                    </div>

                    {/* Transfer */}
                    <div className="py-2.5 flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <Bus className="w-4 h-4 text-[#2d3137] shrink-0 mt-0.5" />
                        <div className="min-w-0">
                          <div className="font-semibold text-[#2d3137] truncate">
                            {selectedTour.bundle.transfer?.type}
                          </div>
                          <div className="text-[12px] text-[#868686] truncate">
                            Встреча в аэропорту
                          </div>
                        </div>
                      </div>
                      <span className="font-bold text-[#2d3137] shrink-0">
                        {Number(
                          selectedTour.bundle.transfer?.price || 0
                        ).toLocaleString('ru-RU')}{' '}
                        $
                      </span>
                    </div>
                  </div>

                  {/* Total Price & Loyalty */}
                  <div className="pt-2 border-t border-[#f4f4f4] flex items-end justify-between">
                    <div>
                      <div className="text-[12px] text-[#868686]">
                        Итого за пакет
                      </div>
                      <div className="text-[24px] font-bold text-[#2d3137] leading-none mt-0.5">
                        {Number(
                          selectedTour.bundle.total_price || 0
                        ).toLocaleString('ru-RU')}{' '}
                        $
                      </div>
                    </div>
                    <div className="text-[12px] font-semibold text-[#4086e4] flex items-center gap-1">
                      <span>+{selectedTour.bundle.loyalty_points || 112}</span>
                      <span className="w-4 h-4 rounded-full bg-[#4086e4] text-white text-[9px] font-bold inline-flex items-center justify-center">
                        P
                      </span>
                    </div>
                  </div>

                  {/* Primary Action Buttons */}
                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        onBookTourBundle &&
                        onBookTourBundle(selectedTour.bundle)
                      }
                      className="w-full py-2.5 px-4 rounded-[8px] bg-[#fddd55] hover:bg-[#ffd300] active:bg-[#fdc500] text-[#2d3137] text-[14px] font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Забронировать тур</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        onOpenHotelResults &&
                        onOpenHotelResults(selectedTour.destination)
                      }
                      className="w-full py-2 px-4 rounded-[8px] bg-[#e5e5e5] hover:bg-[#c7c7c7] text-[#2d3137] text-[13px] font-medium transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <span>Смотреть все отели на карте</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}

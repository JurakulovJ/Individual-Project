import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Menu,
  Sparkles,
  Check,
  Phone,
  MessageSquare,
  FileText,
  User,
  LogOut,
  Building2,
  X,
  BedDouble,
  Plane,
  Bus,
  Car,
  ClipboardList,
} from 'lucide-react';

export default function Header({
  activeTopNav,
  setActiveTopNav,
  currency,
  setCurrency,
  language,
  setLanguage,
  setCurrentView,
  activeVertical,
  setActiveVertical,
  onOpenAITourPage,
  activeOrdersCount = 1,
  loyaltyPointsTotal = 4,
}) {
  const [openDropdown, setOpenDropdown] = useState(null);
  const [showPromoBanner, setShowPromoBanner] = useState(true);
  const [ordersSubFilterOpen, setOrdersSubFilterOpen] = useState(true);
  const headerRef = useRef(null);

  const toggleDropdown = (name) => {
    setOpenDropdown((prev) => (prev === name ? null : name));
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (headerRef.current && !headerRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Lean B2B top navigation: Поиск & Заказы (Поездки removed, Отчётность merged into Поиск/Заказы)
  const navItems = [
    { id: 'search', label: 'Поиск', badge: null },
    {
      id: 'orders',
      label: 'Заказы',
      badge: activeOrdersCount > 0 ? String(activeOrdersCount) : null,
    },
  ];

  const currencies = ['USD, $', 'EUR, €', 'UZS, сум', 'RUB, ₽'];
  const languages = [
    { code: 'ru', label: 'Русский', flag: '🇷🇺' },
    { code: 'en', label: 'English', flag: '🇬🇧' },
    { code: 'uz', label: "O'zbekcha", flag: '🇺🇿' },
  ];

  const handleOpenAIMode = () => {
    setActiveTopNav('search');
    if (onOpenAITourPage) {
      onOpenAITourPage();
    } else {
      setCurrentView('ai-tour');
    }
    setOpenDropdown(null);
  };

  const handleSelectSearchVertical = (verticalId) => {
    setActiveTopNav('search');
    setCurrentView('dashboard');
    setActiveVertical(verticalId);
    setOpenDropdown(null);
  };

  return (
    <header
      ref={headerRef}
      className="sticky top-0 z-50 bg-white rh-card-shadow"
    >
      {/* 1. TOP AI FEATURE ANNOUNCEMENT BANNER (DISMISSIBLE) */}
      {showPromoBanner && (
        <div className="w-full min-h-[40px] px-4 py-1.5 bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 text-white relative flex items-center justify-center">
          <div className="max-w-[1440px] mx-auto pr-8 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center">
            <div className="inline-flex items-center gap-1.5 text-[12px] sm:text-[13px] font-medium leading-snug">
              <Sparkles className="w-4 h-4 text-white shrink-0" />
              <span>
                <strong className="font-semibold">
                  Доступен умный AI-помощник!
                </strong>{' '}
                Соберите готовый тур (перелёт + отель + трансфер) за 30 секунд
                под ваш бюджет
              </span>
            </div>
            <button
              type="button"
              onClick={handleOpenAIMode}
              className="bg-white/20 hover:bg-white/30 text-white text-xs font-semibold px-3 py-1 rounded-full transition shrink-0 cursor-pointer"
            >
              Попробовать →
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowPromoBanner(false)}
            aria-label="Закрыть баннер"
            className="absolute right-3 top-1/2 -translate-y-1/2 hover:bg-white/20 p-1 rounded text-white/90 hover:text-white transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 2. MAIN 60PX ENTERPRISE HEADER BAR */}
      <div className="w-full px-4 lg:px-6 h-[60px] flex items-center justify-between gap-4">
        {/* Left: Desktop Horizontal Navigation Links + AI Tour Shortcut */}
        <div className="flex items-center h-full min-w-0 gap-6">
          <nav className="hidden lg:flex items-center gap-7 h-full">
            {navItems.map((item) => {
              const isActive = activeTopNav === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setActiveTopNav(item.id);
                    if (item.id === 'search') {
                      setCurrentView('dashboard');
                    }
                  }}
                  className={`relative h-full flex items-center gap-1.5 text-[15px] whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? 'font-semibold text-[#2d3137]'
                      : 'font-normal text-[#868686] hover:text-[#2d3137]'
                  }`}
                >
                  <span>{item.label}</span>
                  {item.badge && (
                    <span className="ml-0.5 -mt-3 px-1.5 py-0.2 min-w-[18px] h-[18px] rounded bg-[#ce2121] text-white text-[11px] font-bold flex items-center justify-center leading-none">
                      {item.badge}
                    </span>
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-[3px] bg-[#2d3137] rounded-t-sm" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Tablet / Mobile Compact Nav Pill (< 1024px) */}
          <div className="flex lg:hidden items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setActiveTopNav('search');
                setCurrentView('dashboard');
              }}
              className="px-3 py-1.5 rounded-[8px] bg-[#f4f4f4] text-[#2d3137] text-[13px] font-semibold flex items-center gap-1.5"
            >
              <span>
                {navItems.find((n) => n.id === activeTopNav)?.label || 'Поиск'}
              </span>
              {activeOrdersCount > 0 && (
                <span className="px-1.5 py-0.2 rounded bg-[#ce2121] text-white text-[10px] font-bold">
                  {activeOrdersCount}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={handleOpenAIMode}
              className="px-3 py-1.5 rounded-[8px] bg-gradient-to-r from-violet-600 via-purple-600 to-indigo-600 text-white text-[12px] font-semibold flex items-center gap-1.5 shadow-xs"
            >
              <Sparkles className="w-3.5 h-3.5 text-white shrink-0" />
              <span>Собрать тур</span>
            </button>
          </div>
        </div>

        {/* Right Controls: Desktop Selectors + Burger Menu */}
        <div className="flex items-center gap-3 lg:gap-4 text-[14px] text-[#2d3137] shrink-0">
          <div className="hidden lg:flex items-center gap-3.5">
            {/* Language Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleDropdown('lang')}
                className="flex items-center gap-1.5 py-1.5 px-2 rounded-[8px] hover:bg-[#f4f4f4] transition-colors cursor-pointer"
              >
                <span className="inline-flex w-4 h-3 rounded-[2px] overflow-hidden shrink-0">
                  <svg viewBox="0 0 9 6" className="w-full h-full">
                    <rect fill="#fff" width="9" height="3" />
                    <rect fill="#d52b1e" y="3" width="9" height="3" />
                    <rect fill="#0039a6" y="2" width="9" height="2" />
                  </svg>
                </span>
                <span className="font-normal text-[#2d3137]">{language}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#868686]" />
              </button>

              {openDropdown === 'lang' && (
                <div className="absolute right-0 mt-1.5 w-40 bg-white rounded-[12px] shadow-xl py-1.5 z-50">
                  {languages.map((l) => (
                    <button
                      key={l.code}
                      type="button"
                      onClick={() => {
                        setLanguage(l.label);
                        setOpenDropdown(null);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs flex items-center justify-between hover:bg-[#f4f4f4] cursor-pointer"
                    >
                      <span className="flex items-center gap-2">
                        <span>{l.flag}</span>
                        <span className="font-medium text-[#2d3137]">
                          {l.label}
                        </span>
                      </span>
                      {language === l.label && (
                        <Check className="w-3.5 h-3.5 text-[#4086e4]" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Currency Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleDropdown('currency')}
                className="flex items-center gap-1.5 py-1.5 px-2 rounded-[8px] hover:bg-[#f4f4f4] transition-colors cursor-pointer"
              >
                <span className="w-5 h-5 rounded-[6px] bg-[#f4f4f4] flex items-center justify-center text-[9px] font-bold leading-none text-[#2d3137] tracking-tighter">
                  $€
                </span>
                <span className="font-normal text-[#2d3137]">{currency}</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#868686]" />
              </button>

              {openDropdown === 'currency' && (
                <div className="absolute right-0 mt-1.5 w-36 bg-white rounded-[12px] shadow-xl py-1.5 z-50">
                  {currencies.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setCurrency(c);
                        setOpenDropdown(null);
                      }}
                      className="w-full px-3.5 py-2 text-left text-xs flex items-center justify-between hover:bg-[#f4f4f4] cursor-pointer"
                    >
                      <span className="font-medium text-[#2d3137]">{c}</span>
                      {currency === c && (
                        <Check className="w-3.5 h-3.5 text-[#4086e4]" />
                      )}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Support Dropdown */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleDropdown('support')}
                className="flex items-center gap-1.5 py-1.5 px-2 rounded-[8px] hover:bg-[#f4f4f4] transition-colors cursor-pointer"
              >
                <span className="w-4 h-4 rounded-full bg-[#2d3137] text-white flex items-center justify-center text-[10px] font-bold">
                  ?
                </span>
                <span className="font-normal text-[#2d3137]">Поддержка</span>
                <ChevronDown className="w-3.5 h-3.5 text-[#868686]" />
              </button>

              {openDropdown === 'support' && (
                <div className="absolute right-0 mt-1.5 w-64 bg-white rounded-[12px] shadow-xl p-3.5 z-50 space-y-2.5">
                  <div className="text-xs font-bold text-[#2d3137] border-b border-[#f4f4f4] pb-2">
                    Служба поддержки 24/7
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[#2d3137] cursor-pointer">
                    <Phone className="w-4 h-4 text-[#4086e4]" />
                    <div>
                      <div className="font-semibold">+998 (71) 205-00-00</div>
                      <div className="text-[11px] text-[#868686]">
                        Экстренная линия для агентов
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[#2d3137] cursor-pointer">
                    <MessageSquare className="w-4 h-4 text-[#4086e4]" />
                    <div>
                      <div className="font-semibold">Онлайн-чат с куратором</div>
                      <div className="text-[11px] text-[#868686]">
                        Среднее время ответа: 2 мин
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2.5 text-xs text-[#868686] pt-1 border-t border-[#f4f4f4]">
                    <FileText className="w-4 h-4 text-[#868686]" />
                    <span>Справочный центр B2B</span>
                  </div>
                </div>
              )}
            </div>

            {/* User / Agency Profile Badge */}
            <div className="relative">
              <button
                type="button"
                onClick={() => toggleDropdown('profile')}
                className="flex items-center gap-2 py-1 px-2 rounded-[8px] hover:bg-[#f4f4f4] transition-colors text-left cursor-pointer"
              >
                <div className="w-6 h-6 rounded-full bg-[#2d3137] text-white flex items-center justify-center shrink-0">
                  <User className="w-3.5 h-3.5" />
                </div>
                <div className="leading-tight">
                  <div className="flex items-center gap-1">
                    <span className="text-[11px] text-[#868686] max-w-[125px] truncate">
                      shoshprimecontact@...
                    </span>
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full bg-[#4086e4] text-white text-[10px] font-bold leading-none">
                      P {loyaltyPointsTotal}
                    </span>
                  </div>
                  <div className="text-[12px] font-medium text-[#2d3137]">
                    ООО &quot;Shosh Prime&quot;
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-[#868686]" />
              </button>

              {openDropdown === 'profile' && (
                <div className="absolute right-0 mt-1.5 w-64 bg-white rounded-[12px] shadow-xl p-3.5 z-50 space-y-2">
                  <div className="pb-2 border-b border-[#f4f4f4]">
                    <div className="text-xs font-bold text-[#2d3137]">
                      ООО &quot;Shosh Prime&quot;
                    </div>
                    <div className="text-[11px] text-[#868686]">
                      shoshprimecontact@agency.uz
                    </div>
                    <div className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#f4f4f4] text-[#4086e4] text-[11px] font-semibold">
                      Баланс баллов: {loyaltyPointsTotal} P
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveTopNav('orders');
                      setOpenDropdown(null);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-[8px] text-xs text-[#2d3137] hover:bg-[#f4f4f4] flex items-center gap-2 cursor-pointer"
                  >
                    <Building2 className="w-3.5 h-3.5 text-[#868686]" />
                    <span>Заказы и финансы</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(null)}
                    className="w-full text-left px-2.5 py-1.5 rounded-[8px] text-xs text-[#ce2121] hover:bg-red-50 flex items-center gap-2 cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Выйти из аккаунта</span>
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* 3. RIGHT HAMBURGER MENU ICON & DROPDOWN CARD */}
          <div className="relative">
            <button
              type="button"
              onClick={() => toggleDropdown('menu')}
              className={`p-2 rounded-[8px] transition-colors cursor-pointer ${
                openDropdown === 'menu'
                  ? 'bg-[#f4f4f4] text-[#2d3137]'
                  : 'hover:bg-[#f4f4f4] text-[#2d3137]'
              }`}
              title="Меню платформы"
            >
              <Menu className="w-5 h-5" />
            </button>

            {openDropdown === 'menu' && (
              <div className="absolute right-0 mt-2.5 w-72 sm:w-80 bg-white rounded-[12px] shadow-xl py-3 z-50 max-h-[84vh] overflow-y-auto">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#afafaf] px-4 py-1.5">
                  Поиск
                </div>
                <div className="space-y-0.5 px-2">
                  <button
                    type="button"
                    onClick={() => handleSelectSearchVertical('hotels')}
                    className={`w-full px-3 py-2 rounded-[8px] text-left text-[13px] flex items-center gap-3 transition-colors cursor-pointer ${
                      activeTopNav === 'search' && activeVertical === 'hotels'
                        ? 'bg-[#f4f4f4] font-semibold text-[#2d3137]'
                        : 'text-[#2d3137] hover:bg-[#f4f4f4]'
                    }`}
                  >
                    <BedDouble className="w-4 h-4 text-[#868686] shrink-0" />
                    <span>Отели и квартиры</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectSearchVertical('flights')}
                    className={`w-full px-3 py-2 rounded-[8px] text-left text-[13px] flex items-center gap-3 transition-colors cursor-pointer ${
                      activeTopNav === 'search' && activeVertical === 'flights'
                        ? 'bg-[#f4f4f4] font-semibold text-[#2d3137]'
                        : 'text-[#2d3137] hover:bg-[#f4f4f4]'
                    }`}
                  >
                    <Plane className="w-4 h-4 text-[#868686] shrink-0" />
                    <span>Авиабилеты</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectSearchVertical('transfers')}
                    className={`w-full px-3 py-2 rounded-[8px] text-left text-[13px] flex items-center gap-3 transition-colors cursor-pointer ${
                      activeTopNav === 'search' &&
                      activeVertical === 'transfers'
                        ? 'bg-[#f4f4f4] font-semibold text-[#2d3137]'
                        : 'text-[#2d3137] hover:bg-[#f4f4f4]'
                    }`}
                  >
                    <Bus className="w-4 h-4 text-[#868686] shrink-0" />
                    <span>Трансферы</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectSearchVertical('car-rental')}
                    className={`w-full px-3 py-2 rounded-[8px] text-left text-[13px] flex items-center gap-3 transition-colors cursor-pointer ${
                      activeTopNav === 'search' &&
                      activeVertical === 'car-rental'
                        ? 'bg-[#f4f4f4] font-semibold text-[#2d3137]'
                        : 'text-[#2d3137] hover:bg-[#f4f4f4]'
                    }`}
                  >
                    <Car className="w-4 h-4 text-[#868686] shrink-0" />
                    <span>Аренда авто</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenAIMode}
                    className="w-full px-3 py-2 rounded-[8px] text-left text-[13px] flex items-center justify-between text-purple-700 font-semibold bg-purple-50 hover:bg-purple-100 transition-colors mt-1 cursor-pointer"
                  >
                    <span className="flex items-center gap-3">
                      <Sparkles className="w-4 h-4 text-purple-600 shrink-0" />
                      <span>Собрать тур с AI</span>
                    </span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-purple-600 text-white font-bold uppercase">
                      AI
                    </span>
                  </button>
                </div>

                <div className="border-t border-[#f4f4f4] my-2" />

                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#afafaf] px-4 py-1.5">
                  Управление заказами
                </div>
                <div className="space-y-0.5 px-2">
                  <div>
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTopNav('orders');
                          setOpenDropdown(null);
                        }}
                        className={`flex-1 px-3 py-2 rounded-[8px] text-left text-[13px] flex items-center gap-3 transition-colors cursor-pointer ${
                          activeTopNav === 'orders'
                            ? 'bg-[#f4f4f4] font-semibold text-[#2d3137]'
                            : 'text-[#2d3137] hover:bg-[#f4f4f4]'
                        }`}
                      >
                        <ClipboardList className="w-4 h-4 text-[#868686] shrink-0" />
                        <span>Заказы и отчётность</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setOrdersSubFilterOpen(!ordersSubFilterOpen)
                        }
                        className="p-2 text-[#868686] hover:text-[#2d3137] cursor-pointer"
                      >
                        <ChevronDown
                          className={`w-3.5 h-3.5 transition-transform ${
                            ordersSubFilterOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                    </div>

                    {ordersSubFilterOpen && (
                      <div className="pl-9 pr-2 py-1 space-y-0.5 border-l border-[#f4f4f4] ml-5">
                        {[
                          { id: 'hotels', label: 'Отели' },
                          { id: 'flights', label: 'Авиабилеты' },
                          { id: 'transfers', label: 'Трансферы' },
                        ].map((sub) => (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => {
                              setActiveTopNav('orders');
                              setOpenDropdown(null);
                            }}
                            className="w-full px-2.5 py-1.5 rounded-[6px] text-left text-[12px] text-[#868686] hover:text-[#2d3137] hover:bg-[#f4f4f4] transition-colors block cursor-pointer"
                          >
                            {sub.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* MOBILE / TABLET (<1024px) SETTINGS */}
                <div className="lg:hidden">
                  <div className="border-t border-[#f4f4f4] my-2" />
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#afafaf] px-4 py-1.5">
                    Настройки и профиль
                  </div>

                  <div className="px-4 py-2 space-y-3 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#868686]">Язык:</span>
                      <div className="flex items-center gap-1">
                        {languages.map((l) => (
                          <button
                            key={l.code}
                            type="button"
                            onClick={() => setLanguage(l.label)}
                            className={`px-2 py-1 rounded-[6px] text-[11px] font-medium ${
                              language === l.label
                                ? 'bg-[#2d3137] text-white'
                                : 'bg-[#f4f4f4] text-[#2d3137]'
                            }`}
                          >
                            {l.flag} {l.code.toUpperCase()}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#868686]">Валюта:</span>
                      <div className="flex items-center gap-1 flex-wrap justify-end">
                        {currencies.map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setCurrency(c)}
                            className={`px-2 py-1 rounded-[6px] text-[11px] font-medium ${
                              currency === c
                                ? 'bg-[#fddd55] text-[#2d3137] font-bold'
                                : 'bg-[#f4f4f4] text-[#2d3137]'
                            }`}
                          >
                            {c.split(',')[0]}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="pt-2 border-t border-[#f4f4f4] flex items-center justify-between">
                      <div>
                        <div className="font-bold text-[#2d3137]">
                          ООО &quot;Shosh Prime&quot;
                        </div>
                        <div className="text-[11px] text-[#868686]">
                          Поддержка: +998 (71) 205-00-00
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-[#4086e4] text-white text-[11px] font-bold">
                        P {loyaltyPointsTotal}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

import React, { useState, useEffect } from 'react';
import {
  Users,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Star,
  Loader2,
  ExternalLink,
} from 'lucide-react';
import { searchTransfers } from '../../services/api';
import { getTransferProviderOffers } from '../../services/deeplinks';

export default function TransferResultsView({
  searchParams,
  onBackToDashboard,
  onSelectTransfer,
}) {
  const [transfers, setTransfers] = useState([]);
  const [routeLabel, setRouteLabel] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    searchTransfers({
      tripType: searchParams.transferTripType,
      pickupLocation: searchParams.transferFrom,
      dropoffLocation: searchParams.transferTo,
      date: searchParams.transferDate,
      pickupTime: searchParams.transferTime,
      passengers: searchParams.transferPassengers || 2,
    })
      .then((data) => {
        if (mounted) {
          setTransfers(data.items || []);
          setRouteLabel(data.route_label || '');
        }
      })
      .catch(() => { })
      .finally(() => {
        if (mounted) setLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, [
    searchParams.transferTripType,
    searchParams.transferFrom,
    searchParams.transferTo,
    searchParams.transferDate,
    searchParams.transferTime,
    searchParams.transferPassengers,
  ]);

  return (
    <div className="min-h-screen bg-[#f4f4f4] text-[#2d3137] py-3.5 px-3 sm:px-5">
      <div className="max-w-[1220px] mx-auto space-y-3.5">
        {/* Top Breadcrumb (`Главная > Трансферы`) */}
        <nav
          aria-label="Breadcrumb"
          className="flex items-center gap-1.5 text-[14px]"
        >
          <button
            type="button"
            onClick={onBackToDashboard}
            className="text-[#4086e4] hover:underline font-normal cursor-pointer"
          >
            Главная
          </button>
          <ChevronRight className="w-4 h-4 text-[#868686] stroke-[1.8]" />
          <span className="text-[#2d3137] font-normal">Трансферы</span>
        </nav>

        {/* Top Summary Header */}
        <div className="bg-white rounded-[12px] p-4 rh-card-shadow flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-[20px] font-bold text-[#2d3137]">
              Трансферы:{' '}
              {routeLabel ||
                `${searchParams.transferFrom || 'Аэропорт Стамбул (IST)'} → ${searchParams.transferTo || 'Центр города / Отель'
                }`}
            </h1>
            <p className="text-[13px] text-[#868686] mt-0.5">
              Дата подачи: {searchParams.transferDate || 'пт, 30 окт.'} в{' '}
              {searchParams.transferTime || '12:00'} •{' '}
              {searchParams.transferPassengers || 2} пассажиров
            </p>
          </div>

          <span className="px-3 py-1 rounded-[8px] bg-[#e8f7ee] text-[#1FA614] text-[12.5px] font-semibold">
            Фиксированная цена • Встреча с табличкой
          </span>
        </div>

        {/* Transfer Cards */}
        {loading ? (
          <div className="bg-white rounded-[12px] p-8 rh-card-shadow flex items-center justify-center gap-2 text-[14px] text-[#868686]">
            <Loader2 className="w-4 h-4 animate-spin text-[#868686]" />
            <span>Поиск доступных трансферов...</span>
          </div>
        ) : (
          <div className="space-y-3">
            {transfers.map((tr) => {
              const offers =
                tr.provider_offers?.length > 0
                  ? tr.provider_offers
                  : getTransferProviderOffers(tr, searchParams);

              return (
                <div
                  key={tr.id}
                  className="bg-white rounded-[14px] p-5 rh-card-shadow rh-card-shadow-hover space-y-4"
                >
                  <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="flex flex-col sm:flex-row items-center gap-5 flex-1 w-full">
                      <img
                        src={tr.image}
                        alt={tr.vehicle_class}
                        className="w-48 h-28 object-cover rounded-[10px] bg-[#e5e5e5] shrink-0"
                      />
                      <div className="space-y-2 w-full">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-[17.5px] font-bold text-[#2d3137]">
                            {tr.vehicle_class}
                          </span>
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#23A916] text-white text-[12px] font-bold">
                            <Star className="w-3 h-3 fill-current" />{' '}
                            {tr.carrier_rating}
                          </span>
                        </div>
                        <p className="text-[13px] text-[#868686]">{tr.models}</p>

                        <div className="flex flex-wrap items-center gap-4 text-[13px] text-[#2d3137] pt-1">
                          <span className="flex items-center gap-1.5">
                            <Users className="w-3.5 h-3.5 text-[#868686]" /> до{' '}
                            {tr.capacity} пассажиров
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Briefcase className="w-3.5 h-3.5 text-[#868686]" />{' '}
                            {tr.baggage_allowance} мест багажа
                          </span>
                          <span className="flex items-center gap-1.5 text-[#1FA614] font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />{' '}
                            {tr.free_waiting_time}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 flex flex-col items-end gap-2 border-t md:border-t-0 border-[#f4f4f4] pt-3 md:pt-0 w-full md:w-auto">
                      <div>
                        <div className="text-[13px] text-[#868686] line-through">
                          {tr.old_price} $
                        </div>
                        <div className="text-[22px] font-bold text-[#2d3137] leading-none">
                          от {offers[0]?.price || tr.price} $
                        </div>
                        <div className="text-[12px] text-[#868686] mt-0.5">
                          за автомобиль • {tr.duration}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onSelectTransfer(tr)}
                        className="px-5 py-2 rounded-[8px] bg-[#fddd55] hover:bg-[#ffd300] active:bg-[#fdc500] text-[#2d3137] font-medium text-[13.5px] transition-colors cursor-pointer"
                      >
                        Оформить заказ
                      </button>
                    </div>
                  </div>

                  {/* Direct Transfer Comparison Row */}
                  <div className="pt-3 border-t border-[#f4f4f4] grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {offers.map((off) => (
                      <a
                        key={off.provider}
                        href={off.deep_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={`px-3.5 py-2.5 rounded-[10px] flex items-center justify-between gap-2 transition-colors ${off.is_cheapest
                            ? 'bg-[#fdf3dc] hover:bg-[#fceac4]'
                            : 'bg-[#f4f4f4] hover:bg-[#e5e5e5]'
                          }`}
                      >
                        <div>
                          <div className="text-[13px] font-bold text-[#2d3137] flex items-center gap-1.5">
                            <span>{off.provider}</span>
                            {off.is_cheapest && (
                              <span className="px-1.5 py-0.2 rounded bg-[#23A916] text-white text-[10px] font-bold">
                                Выгодно
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-[#868686]">
                            {off.badge}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="text-[14.5px] font-bold text-[#2d3137]">
                            {off.price} $
                          </span>
                          <ExternalLink className="w-3.5 h-3.5 text-[#4086e4]" />
                        </div>
                      </a>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

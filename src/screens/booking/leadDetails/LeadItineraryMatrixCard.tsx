// @ts-nocheck
import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import {
  ceilAmount,
  computeActivitiesListTotals,
  computeHotelRoomsMatrixTotals,
  computeItineraryRowTotals,
  computeRoundedTotals,
  computeVehicleFleetTotals,
  formatDecimalCurrency,
  formatRoundedCurrency,
  round2,
} from '../../../utils/leadDetailsHelpers';

export const LeadItineraryMatrixCard: React.FC<{
  items: any[];
  discount?: number;
  emptyText?: string;
}> = ({
  items = [],
  discount = 0,
  emptyText = 'No itinerary items available.',
}) => {
  const safeItems = Array.isArray(items) ? items : [];

  const totals = useMemo(() => {
    let baseSum = 0;
    let grossBaseSum = 0;
    let itemDiscountSum = 0;
    let itemIncreaseSum = 0;

    safeItems.forEach((row) => {
      const t = computeItineraryRowTotals(row);
      grossBaseSum += t.grossTotal;
      itemDiscountSum += t.discountTotal;
      itemIncreaseSum += t.increaseTotal;
      baseSum += t.netTotal;
    });

    const { cgstAmount } = computeRoundedTotals(baseSum, discount);
    return {
      grossBasePrice: round2(grossBaseSum),
      itemDiscount: round2(itemDiscountSum),
      itemIncrease: round2(itemIncreaseSum),
      basePrice: round2(baseSum),
      tax: cgstAmount,
    };
  }, [safeItems, discount]);

  if (safeItems.length === 0) {
    return (
      <View style={styles.emptyBox}>
        <Text style={styles.emptyText}>{emptyText}</Text>
      </View>
    );
  }

  return (
    <View style={styles.wrapper}>
      {safeItems.map((row: any, index: number) => {
        const str = String(
          row.type || row.item || row.name || ''
        ).toLowerCase();
        const hasRoomsMatrix =
          Array.isArray(row.savedRoomsMatrix) && row.savedRoomsMatrix.length > 0;
        const isTransport =
          !hasRoomsMatrix &&
          (str.includes('transport') ||
            str.includes('car') ||
            str.includes('vehicle') ||
            (Array.isArray(row.savedVehiclesFleet) &&
              row.savedVehiclesFleet.length > 0));
        const isHotel =
          hasRoomsMatrix ||
          (!isTransport &&
            (str.includes('hotel') ||
              str.includes('stay') ||
              str.includes('resort') ||
              str.includes('camp') ||
              str.includes('homestay') ||
              (Array.isArray(row.hotels) && row.hotels.length > 0)));
        const parts = Array.isArray(row.particulars) ? row.particulars : [];
        const rowTotals = computeItineraryRowTotals(row);

        const roomTotals = hasRoomsMatrix
          ? computeHotelRoomsMatrixTotals(row.savedRoomsMatrix)
          : null;
        const fleetTotals =
          isTransport && row.savedVehiclesFleet?.length > 0
            ? computeVehicleFleetTotals(row.savedVehiclesFleet)
            : null;
        const actTotals =
          !isHotel && !isTransport && row.savedActivities?.length > 0
            ? computeActivitiesListTotals(row.savedActivities)
            : null;

        const displayName = isHotel
          ? row.savedRoomsMatrix?.[0]?.hotelName || row.name || 'Hotel'
          : isTransport
          ? row.savedVehiclesFleet?.[0]?.vehicleName ||
            row.name ||
            row.item ||
            'Transport'
          : row.savedActivities?.[0]?.activityName ||
            row.name ||
            row.item ||
            'Activity';

        return (
          <View key={`matrix-item-${index}`} style={styles.rowCard}>
            <View style={styles.rowTop}>
              <View style={styles.dayBadge}>
                <Text style={styles.dayBadgeText}>Day {row.day || 1}</Text>
              </View>
              <Text style={styles.cityText}>{row.city || '-'}</Text>
              <View style={styles.typePill}>
                <Text style={styles.typePillText}>
                  {isHotel ? 'HOTEL' : isTransport ? 'TRANSPORT' : 'ACTIVITY'}
                </Text>
              </View>
            </View>

            <Text style={styles.itemTitle}>{displayName}</Text>

            {isHotel && hasRoomsMatrix && (
              <View style={styles.subList}>
                {row.savedRoomsMatrix.map((rm: any, rIdx: number) => (
                  <View key={rIdx} style={styles.subItem}>
                    <Text style={styles.subItemTitle}>
                      {rm.hotelName || 'Hotel'} · {rm.roomType || 'Room'} (
                      {rm.rentType || 'MAP'}) × {rm.quantity || 1}
                    </Text>
                    <Text style={styles.subItemMeta}>
                      Room: ₹{rm.roomBasePrice || 0} · Meal: ₹
                      {rm.totalMealPrice || 0}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {isTransport && row.savedVehiclesFleet?.length > 0 && (
              <View style={styles.subList}>
                {row.savedVehiclesFleet.map((vf: any, vIdx: number) => (
                  <View key={vIdx} style={styles.subItem}>
                    <Text style={styles.subItemTitle}>
                      {vf.vehicleName || 'Vehicle'} × {vf.quantity || 1}
                    </Text>
                    <Text style={styles.subItemMeta}>
                      {vf.isFullCar ? 'Full Car' : 'Seat Basis'} · Base: ₹
                      {vf.vehicleBasePrice || vf.vehicleTotalRate || 0}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {!isHotel && !isTransport && row.savedActivities?.length > 0 && (
              <View style={styles.subList}>
                {row.savedActivities.map((act: any, aIdx: number) => (
                  <View key={aIdx} style={styles.subItem}>
                    <Text style={styles.subItemTitle}>
                      {act.activityName || act.name || 'Activity'}
                    </Text>
                    <Text style={styles.subItemMeta}>
                      {act.activityType || 'Sightseeing'} · Duration:{' '}
                      {act.duration || 'N/A'}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {!hasRoomsMatrix &&
              !(isTransport && row.savedVehiclesFleet?.length > 0) &&
              !(!isHotel && !isTransport && row.savedActivities?.length > 0) &&
              parts.length > 0 && (
                <Text style={styles.subItemMeta}>
                  {isHotel
                    ? `Room: ₹${parts[0] || 0} · Child: ₹${
                        parts[1] || 0
                      } · Meal: ${parts[10] || 'MAP'}`
                    : isTransport
                    ? `₹${parts[0] || 0} · ${parts[1] || 'vehicle'} · ${
                        parts[2] || 0
                      } Seats`
                    : parts.slice(0, 3).join(' · ')}
                </Text>
              )}

            <View style={styles.priceFooter}>
              <Text style={styles.priceMeta}>
                Gross: ₹{ceilAmount(rowTotals.grossTotal)}
                {rowTotals.discountTotal > 0
                  ? ` · Disc: -₹${ceilAmount(rowTotals.discountTotal)}`
                  : ''}
                {rowTotals.increaseTotal > 0
                  ? ` · Inc: +₹${ceilAmount(rowTotals.increaseTotal)}`
                  : ''}
                {roomTotals
                  ? ` (Room ₹${ceilAmount(roomTotals.roomTotal)}, Meal ₹${ceilAmount(
                      roomTotals.mealTotal
                    )})`
                  : fleetTotals
                  ? ''
                  : actTotals
                  ? ''
                  : ''}
              </Text>
              <Text style={styles.netPrice}>
                ₹ {ceilAmount(rowTotals.netTotal)}
              </Text>
            </View>
          </View>
        );
      })}

      {/* Totals Breakdown matching QuotationDynamicItineraryTable */}
      <View style={styles.totalsBox}>
        {(totals.itemDiscount > 0 ||
          totals.itemIncrease > 0 ||
          Number(discount) > 0) && (
          <>
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Total (Before Adjustment)</Text>
              <Text style={styles.totalVal}>
                ₹ {formatDecimalCurrency(totals.grossBasePrice)}
              </Text>
            </View>
            {totals.itemIncrease > 0 && (
              <View style={styles.totalRow}>
                <Text style={[styles.totalLabel, { color: '#2563EB' }]}>
                  Item Increase (Prime Day)
                </Text>
                <Text style={[styles.totalVal, { color: '#2563EB' }]}>
                  + ₹ {formatDecimalCurrency(totals.itemIncrease)}
                </Text>
              </View>
            )}
            {(totals.itemDiscount > 0 || Number(discount) > 0) && (
              <>
                <View style={styles.totalRow}>
                  <Text style={[styles.totalLabel, { color: '#E11D48' }]}>
                    Item Discount
                  </Text>
                  <Text style={[styles.totalVal, { color: '#E11D48' }]}>
                    - ₹ {formatDecimalCurrency(totals.itemDiscount)}
                  </Text>
                </View>
                <View style={styles.totalRow}>
                  <Text style={[styles.totalLabel, { color: '#E11D48' }]}>
                    Grand Discount
                  </Text>
                  <Text style={[styles.totalVal, { color: '#E11D48' }]}>
                    - ₹ {formatDecimalCurrency(discount)}
                  </Text>
                </View>
              </>
            )}
          </>
        )}

        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Base Subtotal</Text>
          <Text style={styles.totalVal}>
            ₹{' '}
            {formatDecimalCurrency(
              Math.max(0, totals.basePrice - round2(discount))
            )}
          </Text>
        </View>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Base CGST (2.5%)</Text>
          <Text style={styles.totalVal}>
            ₹ {formatDecimalCurrency(totals.tax)}
          </Text>
        </View>
        <View style={styles.totalRow}>
          <Text style={styles.totalLabel}>Base SGST (2.5%)</Text>
          <Text style={styles.totalVal}>
            ₹ {formatDecimalCurrency(totals.tax)}
          </Text>
        </View>
        <View style={styles.grandRow}>
          <Text style={styles.grandLabel}>Grand Estimated Total</Text>
          <Text style={styles.grandVal}>
            ₹{' '}
            {formatRoundedCurrency(
              Math.max(0, totals.basePrice + totals.tax * 2 - round2(discount))
            )}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: { gap: 8 },
  emptyBox: {
    padding: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderStyle: 'dashed',
    alignItems: 'center',
  },
  emptyText: { fontSize: 12, color: '#64748B', textAlign: 'center' },
  rowCard: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 10,
    gap: 6,
  },
  rowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dayBadge: {
    backgroundColor: '#FFEDD5',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  dayBadgeText: { fontSize: 10.5, fontWeight: '700', color: '#C2410C' },
  cityText: { flex: 1, fontSize: 11.5, fontWeight: '700', color: '#334155' },
  typePill: {
    backgroundColor: '#EFF6FF',
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  typePillText: { fontSize: 9.5, fontWeight: '800', color: '#2563EB' },
  itemTitle: { fontSize: 12.5, fontWeight: '800', color: '#0F172A' },
  subList: { gap: 4 },
  subItem: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  subItemTitle: { fontSize: 11, fontWeight: '700', color: '#1E293B' },
  subItemMeta: { fontSize: 10.5, color: '#64748B', marginTop: 1 },
  priceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 6,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    gap: 8,
  },
  priceMeta: { flex: 1, fontSize: 10.5, color: '#475569' },
  netPrice: { fontSize: 13, fontWeight: '800', color: '#059669' },
  totalsBox: {
    backgroundColor: '#F1F5F9',
    borderRadius: 12,
    padding: 10,
    gap: 4,
  },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between' },
  totalLabel: { fontSize: 11.5, fontWeight: '600', color: '#475569' },
  totalVal: { fontSize: 11.5, fontWeight: '700', color: '#0F172A' },
  grandRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 6,
    marginTop: 4,
    borderTopWidth: 1,
    borderTopColor: '#CBD5E1',
  },
  grandLabel: { fontSize: 13, fontWeight: '800', color: '#0F172A' },
  grandVal: { fontSize: 14, fontWeight: '800', color: '#EA580C' },
});

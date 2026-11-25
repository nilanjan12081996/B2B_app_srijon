import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import { BottomSheet, PrimaryButton } from '../components/FieldComponents';
import { fmtDate, MONTHS_LONG, plural, TODAY, WEEKDAYS } from '../components/helpers';
import { C } from '../components/theme';

export const CalendarSheet = ({
  visible,
  mode,
  title,
  start,
  end,
  onApply,
  onClose,
}: {
  visible: boolean;
  mode: 'single' | 'range';
  title: string;
  start: Date;
  end: Date;
  onApply: (s: Date, e: Date) => void;
  onClose: () => void;
}) => {
  const [view, setView] = useState(
    new Date(start.getFullYear(), start.getMonth(), 1),
  );
  const [selStart, setSelStart] = useState<Date | null>(start);
  const [selEnd, setSelEnd] = useState<Date | null>(end);

  useEffect(() => {
    if (visible) {
      setView(new Date(start.getFullYear(), start.getMonth(), 1));
      setSelStart(start);
      setSelEnd(mode === 'range' ? end : null);
    }
  }, [visible, start, end, mode]);

  const y = view.getFullYear();
  const m = view.getMonth();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < new Date(y, m, 1).getDay(); i++) cells.push(null);
  for (let d = 1; d <= new Date(y, m + 1, 0).getDate(); d++)
    cells.push(new Date(y, m, d));
  while (cells.length % 7) cells.push(null);
  const rows: (Date | null)[][] = [];
  for (let i = 0; i < cells.length; i += 7) rows.push(cells.slice(i, i + 7));

  const canPrev = y > TODAY.getFullYear() || m > TODAY.getMonth();

  const pick = (d: Date) => {
    if (d.getTime() < TODAY.getTime()) return;
    if (mode === 'single') {
      setSelStart(d);
      return;
    }
    if (
      !selStart ||
      (selStart && selEnd && selStart.getTime() !== selEnd.getTime())
    ) {
      setSelStart(d);
      setSelEnd(null);
    } else if (!selEnd || selStart.getTime() === selEnd.getTime()) {
      if (d.getTime() < selStart.getTime()) {
        setSelStart(d);
        setSelEnd(null);
      } else {
        setSelEnd(d);
      }
    }
  };

  const nights =
    selStart && selEnd
      ? Math.round((selEnd.getTime() - selStart.getTime()) / 86400000)
      : 0;

  return (
    <BottomSheet visible={visible} onClose={onClose} title={title}>
      <View style={styles.calHead}>
        <TouchableOpacity
          disabled={!canPrev}
          onPress={() => setView(new Date(y, m - 1, 1))}
          style={[styles.calNav, !canPrev && { opacity: 0.3 }]}
        >
          <Feather name="chevron-left" size={18} color={C.text} />
        </TouchableOpacity>
        <Text style={styles.calMonth}>
          {MONTHS_LONG[m]} {y}
        </Text>
        <TouchableOpacity
          onPress={() => setView(new Date(y, m + 1, 1))}
          style={styles.calNav}
        >
          <Feather name="chevron-right" size={18} color={C.text} />
        </TouchableOpacity>
      </View>

      <View style={styles.calWeek}>
        {WEEKDAYS.map((w, i) => (
          <Text key={i} style={styles.calWeekText}>
            {w}
          </Text>
        ))}
      </View>

      {rows.map((r, ri) => (
        <View key={ri} style={{ flexDirection: 'row' }}>
          {r.map((d, ci) => {
            if (!d) return <View key={ci} style={styles.calCell} />;
            const t = d.getTime();
            const disabled = t < TODAY.getTime();
            const isStart = !!selStart && t === selStart.getTime();
            const isEnd = !!selEnd && t === selEnd.getTime();
            const inRange =
              !!selStart &&
              !!selEnd &&
              t > selStart.getTime() &&
              t < selEnd.getTime();
            const isToday = t === TODAY.getTime();
            return (
              <TouchableOpacity
                key={ci}
                disabled={disabled}
                activeOpacity={0.7}
                onPress={() => pick(d)}
                style={[
                  styles.calCell,
                  inRange && { backgroundColor: C.primarySoft },
                ]}
              >
                <View
                  style={[
                    styles.calDay,
                    (isStart || isEnd) && { backgroundColor: C.primary },
                    isToday &&
                      !isStart &&
                      !isEnd && { borderWidth: 1, borderColor: C.primary },
                  ]}
                >
                  <Text
                    style={[
                      styles.calDayText,
                      disabled && { color: '#CFC6BC' },
                      (isStart || isEnd) && {
                        color: '#fff',
                        fontWeight: '700',
                      },
                    ]}
                  >
                    {d.getDate()}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      ))}

      <Text style={styles.calSummary}>
        {selStart
          ? mode === 'range'
            ? `${fmtDate(selStart)}  →  ${fmtDate(selEnd ?? selStart)}${
                nights ? `  ·  ${plural(nights, 'night', 'nights')}` : ''
              }`
            : fmtDate(selStart)
          : 'Select a date'}
      </Text>
      <PrimaryButton
        label="Apply"
        icon="check"
        onPress={() => selStart && onApply(selStart, selEnd ?? selStart)}
        disabled={!selStart}
      />
    </BottomSheet>
  );
};

const styles = StyleSheet.create({
  calHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  calNav: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: C.bg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calMonth: { fontSize: 16, fontWeight: '600', color: C.text },
  calWeek: { flexDirection: 'row', marginBottom: 6 },
  calWeekText: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    color: C.muted,
    fontWeight: '600',
  },
  calCell: {
    flex: 1,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calDay: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calDayText: { fontSize: 14, color: C.text },
  calSummary: {
    textAlign: 'center',
    fontSize: 13.5,
    color: C.textSoft,
    fontWeight: '600',
    marginVertical: 14,
  },
});


import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';
import { performLogout } from '../../../../slice/authSlice';
import { fetchPackageDetails } from '../../../../slice/tourSlice';
import { RootState } from '../../../../store';
import { Header } from '../../components/Header';
import { C, shadow } from '../../components/theme';
import { MenuSheet } from '../../sheets/MenuSheet';

interface SubSection {
  title: string;
  items: string[];
}

interface ParsedExclusions {
  mainExclusions: string[];
  subExclusions: SubSection[];
  noteItems: string[];
  travelTipsSections: SubSection[];
}

const decodeHtmlEntities = (str: string) =>
  str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;|&rsquo;|&lsquo;/gi, "'")
    .replace(/&rdquo;|&ldquo;/gi, '"')
    .replace(/&ndash;|&mdash;/gi, '–')
    .replace(/&bull;/gi, '•')
    .replace(/&#8377;|&rupee;/gi, '₹');

const cleanText = (html: string) =>
  decodeHtmlEntities(html)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const extractBlockItems = (chunkHtml: string): string[] => {
  if (!chunkHtml || !chunkHtml.trim()) return [];
  const items: string[] = [];

  const liRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
  let liMatch: RegExpExecArray | null;
  let remaining = chunkHtml;
  while ((liMatch = liRegex.exec(chunkHtml)) !== null) {
    const txt = cleanText(liMatch[1]);
    if (txt) items.push(txt);
  }
  remaining = remaining.replace(/<ul[^>]*>[\s\S]*?<\/ul>/gi, '');
  remaining = remaining.replace(/<ol[^>]*>[\s\S]*?<\/ol>/gi, '');

  const pRegex = /<p[^>]*>([\s\S]*?)<\/p>/gi;
  let pMatch: RegExpExecArray | null;
  while ((pMatch = pRegex.exec(remaining)) !== null) {
    const txt = cleanText(pMatch[1]);
    if (txt) items.push(txt);
  }
  remaining = remaining.replace(/<p[^>]*>[\s\S]*?<\/p>/gi, '');

  const leftover = cleanText(remaining);
  if (leftover) {
    items.push(leftover);
  }

  return items;
};

const splitHeadingSegments = (html?: string | null) => {
  if (!html || !String(html).trim()) return [];
  const raw = String(html);
  const headingRegex = /<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi;
  const segments: Array<{ heading: string; content: string }> = [];

  let lastIndex = 0;
  let currentHeading = '';
  let match: RegExpExecArray | null;

  while ((match = headingRegex.exec(raw)) !== null) {
    const chunk = raw.slice(lastIndex, match.index);
    if (chunk.trim()) {
      segments.push({ heading: currentHeading, content: chunk });
    }
    currentHeading = cleanText(match[1]);
    lastIndex = headingRegex.lastIndex;
  }

  const tail = raw.slice(lastIndex);
  if (tail.trim()) {
    segments.push({ heading: currentHeading, content: tail });
  }

  const expanded: Array<{ heading: string; content: string }> = [];
  segments.forEach(seg => {
    const strongHeadingRegex =
      /<p[^>]*>\s*<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>\s*:?\s*<\/p>/gi;
    if (strongHeadingRegex.test(seg.content) && !seg.heading) {
      strongHeadingRegex.lastIndex = 0;
      let sLast = 0;
      let sHead = seg.heading;
      let sMatch: RegExpExecArray | null;
      while ((sMatch = strongHeadingRegex.exec(seg.content)) !== null) {
        const subChunk = seg.content.slice(sLast, sMatch.index);
        if (subChunk.trim()) {
          expanded.push({ heading: sHead, content: subChunk });
        }
        sHead = cleanText(sMatch[1]).replace(/\s*:\s*$/, '');
        sLast = strongHeadingRegex.lastIndex;
      }
      const sTail = seg.content.slice(sLast);
      if (sTail.trim()) {
        expanded.push({ heading: sHead, content: sTail });
      }
    } else {
      expanded.push(seg);
    }
  });

  return expanded;
};

const parseExclusionsData = (
  exclusionsHtml?: string | null,
  inclusionsHtml?: string | null
): ParsedExclusions => {
  const result: ParsedExclusions = {
    mainExclusions: [],
    subExclusions: [],
    noteItems: [],
    travelTipsSections: [],
  };

  // 1. Parse primary exclusions HTML
  const exSegments = splitHeadingSegments(exclusionsHtml);
  let inInclusionBlock = false;

  exSegments.forEach(seg => {
    const hUpper = seg.heading.trim().toUpperCase();

    if (hUpper.includes('INCLUSION')) {
      inInclusionBlock = true;
      return;
    }
    if (hUpper.includes('EXCLUSION')) {
      inInclusionBlock = false;
    }
    if (inInclusionBlock) return;

    const items = extractBlockItems(seg.content);
    if (items.length === 0) return;

    if (!hUpper || hUpper.includes('EXCLUSION')) {
      result.mainExclusions.push(...items);
    } else if (/^NOTES?$/.test(hUpper) || hUpper === 'IMPORTANT NOTE') {
      result.noteItems.push(...items);
    } else if (hUpper.includes('TRAVEL TIPS')) {
      const subTitle = hUpper.replace(/^TRAVEL\s*TIPS\s*/i, '').trim();
      result.travelTipsSections.push({ title: subTitle, items });
    } else {
      result.subExclusions.push({ title: hUpper, items });
    }
  });

  // 2. Fallback: extract any embedded exclusions or shared Note/Travel tips from inclusions HTML
  if (inclusionsHtml && String(inclusionsHtml).trim()) {
    const incSegments = splitHeadingSegments(inclusionsHtml);
    let insideExclusionInInc = false;

    incSegments.forEach(seg => {
      const hUpper = seg.heading.trim().toUpperCase();
      if (hUpper.includes('EXCLUSION')) {
        insideExclusionInInc = true;
      } else if (hUpper.includes('INCLUSION')) {
        insideExclusionInInc = false;
      }

      const items = extractBlockItems(seg.content);
      if (items.length === 0) return;

      if (insideExclusionInInc && result.mainExclusions.length === 0) {
        if (hUpper.includes('EXCLUSION')) {
          result.mainExclusions.push(...items);
        } else if (!/^NOTES?$/.test(hUpper) && !hUpper.includes('TRAVEL TIPS')) {
          result.subExclusions.push({ title: hUpper, items });
        }
      }

      if (
        result.noteItems.length === 0 &&
        (/^NOTES?$/.test(hUpper) || hUpper === 'IMPORTANT NOTE')
      ) {
        result.noteItems.push(...items);
      }

      if (
        result.travelTipsSections.length === 0 &&
        hUpper.includes('TRAVEL TIPS')
      ) {
        const subTitle = hUpper.replace(/^TRAVEL\s*TIPS\s*/i, '').trim();
        result.travelTipsSections.push({ title: subTitle, items });
      }
    });
  }

  return result;
};

const formatOverline = (tourName?: string, totalDays?: number) => {
  const name = (tourName || 'PACKAGE TOUR').trim();
  const durationMatch = name.match(/\s*(\d+\s*N\s*\d+\s*D)\s*$/i);
  if (durationMatch) {
    const base = name.slice(0, durationMatch.index).trim();
    const dur = durationMatch[1].replace(/\s+/g, ' ').toUpperCase();
    return `${base.toUpperCase()} · ${dur}`;
  }
  if (totalDays && totalDays > 0) {
    const nights = Math.max(0, totalDays - 1);
    return `${name.toUpperCase()} · ${nights}N ${totalDays}D`;
  }
  return name.toUpperCase();
};

export default function PackageExclusionScreen({ navigation, route }: any) {
  const dispatch = useDispatch();
  const { itineraryData, isPackageDetailsLoading } = useSelector(
    (state: RootState) => state.tour
  );

  const packageId = route?.params?.packageId;
  const fallbackTitle = route?.params?.title;
  const fallbackTotalDays = route?.params?.totalDays;

  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (
      packageId &&
      (!itineraryData || Number(itineraryData.id) !== Number(packageId))
    ) {
      dispatch(fetchPackageDetails(packageId) as any);
    }
  }, [dispatch, packageId, itineraryData]);

  const activeDetails = useMemo(() => {
    if (!itineraryData) return null;
    if (packageId != null && Number(itineraryData.id) !== Number(packageId)) {
      return null;
    }
    return itineraryData;
  }, [itineraryData, packageId]);

  const parsed = useMemo(
    () =>
      parseExclusionsData(
        activeDetails?.exclusions,
        activeDetails?.inclusions
      ),
    [activeDetails?.exclusions, activeDetails?.inclusions]
  );

  const overlineText = useMemo(
    () =>
      formatOverline(
        activeDetails?.tourName || fallbackTitle,
        Number(activeDetails?.totalDays) || Number(fallbackTotalDays) || undefined
      ),
    [
      activeDetails?.tourName,
      activeDetails?.totalDays,
      fallbackTitle,
      fallbackTotalDays,
    ]
  );

  const hasAnyContent =
    parsed.mainExclusions.length > 0 ||
    parsed.subExclusions.length > 0 ||
    parsed.noteItems.length > 0 ||
    parsed.travelTipsSections.length > 0;

  const handleLogout = useCallback(() => {
    Alert.alert(
      'Log Out',
      'Are you sure you want to log out?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => dispatch(performLogout() as any),
        },
      ],
      { cancelable: true }
    );
  }, [dispatch]);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      <Header onMenuPress={() => setMenuOpen(true)} />

      {/* Sub-header Back Bar */}
      <View style={styles.subHeader}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => navigation.goBack()}
          style={styles.backBtn}
          hitSlop={8}
        >
          <Feather name="arrow-left" size={18} color={C.text} />
          <Text style={styles.subHeaderTitle}>Exclusion</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Top Title Section */}
        <View style={styles.heroSection}>
          <Text style={styles.overline}>{overlineText}</Text>
          <Text style={styles.pageTitle}>What's not included</Text>
          <Text style={styles.pageSubtitle}>
            Package exclusions, notes and important qualifications.
          </Text>
        </View>

        {isPackageDetailsLoading && !activeDetails ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={C.primary} />
            <Text style={styles.loadingText}>Loading package exclusions...</Text>
          </View>
        ) : !hasAnyContent ? (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <Feather name="x-circle" size={20} color="#D33A2C" />
              <Text style={styles.cardTitle}>Exclusions</Text>
            </View>
            <Text style={styles.emptyText}>No exclusions available.</Text>
          </View>
        ) : (
          <>
            {/* 1. Exclusions White Card */}
            {(parsed.mainExclusions.length > 0 ||
              parsed.subExclusions.length > 0) && (
              <View style={styles.card}>
                <View style={styles.cardHeader}>
                  <Feather name="x-circle" size={20} color="#D33A2C" />
                  <Text style={styles.cardTitle}>Exclusions</Text>
                </View>

                {parsed.mainExclusions.length > 0 && (
                  <View style={styles.bulletGroup}>
                    {parsed.mainExclusions.map((itemText, idx) => (
                      <View key={idx} style={styles.bulletRow}>
                        <Feather
                          name="minus"
                          size={14}
                          color={C.muted}
                          style={styles.dashIcon}
                        />
                        <Text style={styles.bulletText}>{itemText}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {parsed.mainExclusions.length > 0 &&
                  parsed.subExclusions.length > 0 && (
                    <View style={styles.divider} />
                  )}

                {parsed.subExclusions.map((sec, sIdx) => (
                  <View
                    key={`${sec.title}-${sIdx}`}
                    style={sIdx > 0 ? styles.subSectionSpaced : styles.subSection}
                  >
                    <Text style={styles.subHeading}>{sec.title}</Text>
                    <View style={styles.bulletGroup}>
                      {sec.items.map((itemText, iIdx) => (
                        <View key={iIdx} style={styles.bulletRow}>
                          <Feather
                            name="minus"
                            size={14}
                            color={C.muted}
                            style={styles.dashIcon}
                          />
                          <Text style={styles.bulletText}>{itemText}</Text>
                        </View>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* 2. Note Peach Card */}
            {parsed.noteItems.length > 0 && (
              <View style={styles.noteCard}>
                <View style={styles.cardHeader}>
                  <Feather name="info" size={20} color={C.primary} />
                  <Text style={styles.cardTitle}>Note</Text>
                </View>

                {parsed.noteItems.map((noteText, idx) => (
                  <View key={idx}>
                    {idx > 0 && <View style={styles.noteDivider} />}
                    <Text style={styles.paragraphText}>{noteText}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* 3. Travel Tips White Card */}
            {parsed.travelTipsSections.length > 0 && (
              <View style={[styles.card, { marginTop: 14 }]}>
                <View style={styles.cardHeader}>
                  <MaterialCommunityIcons
                    name="bag-suitcase-outline"
                    size={21}
                    color={C.primary}
                  />
                  <Text style={styles.cardTitle}>Travel tips</Text>
                </View>

                {parsed.travelTipsSections.map((tipSec, tIdx) => (
                  <View
                    key={tIdx}
                    style={tIdx > 0 ? { marginTop: 14 } : undefined}
                  >
                    {tipSec.title ? (
                      <Text style={styles.subHeading}>{tipSec.title}</Text>
                    ) : null}
                    <View style={styles.tipsParagraphGroup}>
                      {tipSec.items.map((tipText, iIdx) => (
                        <Text key={iIdx} style={styles.paragraphText}>
                          {tipText}
                        </Text>
                      ))}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <MenuSheet
        visible={menuOpen}
        favCount={0}
        onClose={() => setMenuOpen(false)}
        onSaved={() => navigation.navigate('Home')}
        onProfile={() => navigation.navigate('MyProfile')}
        onLogout={handleLogout}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: C.bg,
  },
  subHeader: {
    backgroundColor: C.header,
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: C.borderSoft,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  subHeaderTitle: {
    fontSize: 15,
    fontWeight: '600',
    color: C.text,
    marginLeft: 12,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 18,
    paddingBottom: 36,
  },
  heroSection: {
    marginBottom: 18,
    paddingHorizontal: 2,
  },
  overline: {
    fontSize: 10.5,
    fontWeight: '700',
    letterSpacing: 1,
    color: C.primary,
    textTransform: 'uppercase',
  },
  pageTitle: {
    fontSize: 23,
    fontWeight: '800',
    color: C.text,
    marginTop: 4,
  },
  pageSubtitle: {
    fontSize: 13.5,
    color: C.muted,
    marginTop: 6,
    lineHeight: 19,
  },
  loadingCard: {
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 28,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 13.5,
    color: C.muted,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
    ...shadow,
  },
  noteCard: {
    backgroundColor: '#FFF3E8',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: '#F2DAC6',
    padding: 18,
    marginTop: 14,
    ...shadow,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  cardTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: C.text,
    marginLeft: 10,
  },
  bulletGroup: {
    gap: 11,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  dashIcon: {
    marginTop: 3,
    marginRight: 10,
  },
  bulletText: {
    flex: 1,
    fontSize: 13.5,
    color: C.textSoft,
    lineHeight: 20,
  },
  divider: {
    height: 1,
    backgroundColor: C.borderSoft,
    marginVertical: 16,
  },
  noteDivider: {
    height: 1,
    backgroundColor: 'rgba(196, 83, 26, 0.14)',
    marginVertical: 14,
  },
  subSection: {},
  subSectionSpaced: {
    marginTop: 16,
  },
  subHeading: {
    fontSize: 11.5,
    fontWeight: '700',
    color: C.text,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    marginBottom: 10,
  },
  tipsParagraphGroup: {
    gap: 12,
  },
  paragraphText: {
    fontSize: 13.5,
    color: C.textSoft,
    lineHeight: 20,
  },
  emptyText: {
    fontSize: 13.5,
    color: C.muted,
  },
});


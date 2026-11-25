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
import Ionicons from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useDispatch, useSelector } from 'react-redux';
import { performLogout } from '../../../../slice/authSlice';
import { fetchPackageDetails } from '../../../../slice/tourSlice';
import { RootState } from '../../../../store';
import { Header } from '../../components/Header';
import { C, shadow } from '../../components/theme';
import { MenuSheet } from '../../sheets/MenuSheet';

interface PolicyBlock {
  type: 'paragraph' | 'bullet' | 'table';
  text?: string;
  rows?: string[][];
}

interface PolicySection {
  title: string;
  blocks: PolicyBlock[];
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

const stripTags = (html: string) =>
  decodeHtmlEntities(html)
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const stripWithLineBreaks = (html: string) =>
  decodeHtmlEntities(html.replace(/<br\s*\/?>/gi, '\n'))
    .replace(/<[^>]*>/g, ' ')
    .split('\n')
    .map(l => l.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .join('\n');

const parseContentBlocks = (contentHtml: string): PolicyBlock[] => {
  const blocks: PolicyBlock[] = [];
  if (!contentHtml || !contentHtml.trim()) return blocks;

  const tokenRegex =
    /(<table[\s\S]*?<\/table>|<ul[\s\S]*?<\/ul>|<ol[\s\S]*?<\/ol>|<p[^>]*>[\s\S]*?<\/p>)/gi;

  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const pushLeftover = (chunk: string) => {
    const txt = stripWithLineBreaks(chunk);
    if (txt) blocks.push({ type: 'paragraph', text: txt });
  };

  while ((match = tokenRegex.exec(contentHtml)) !== null) {
    if (match.index > lastIndex) {
      pushLeftover(contentHtml.slice(lastIndex, match.index));
    }
    const token = match[0];

    if (/^<table/i.test(token)) {
      const rows: string[][] = [];
      const trRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
      let trMatch: RegExpExecArray | null;
      while ((trMatch = trRegex.exec(token)) !== null) {
        const cells: string[] = [];
        const tdRegex = /<(?:td|th)[^>]*>([\s\S]*?)<\/(?:td|th)>/gi;
        let tdMatch: RegExpExecArray | null;
        while ((tdMatch = tdRegex.exec(trMatch[1])) !== null) {
          const cellText = stripTags(tdMatch[1]);
          cells.push(cellText);
        }
        if (cells.some(Boolean)) rows.push(cells);
      }
      if (rows.length > 0) {
        blocks.push({ type: 'table', rows });
      }
    } else if (/^<(?:ul|ol)/i.test(token)) {
      const liRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
      let liMatch: RegExpExecArray | null;
      while ((liMatch = liRegex.exec(token)) !== null) {
        const txt = stripTags(liMatch[1]);
        if (txt) blocks.push({ type: 'bullet', text: txt });
      }
    } else if (/^<p/i.test(token)) {
      const txt = stripWithLineBreaks(token);
      if (txt) blocks.push({ type: 'paragraph', text: txt });
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < contentHtml.length) {
    pushLeftover(contentHtml.slice(lastIndex));
  }

  return blocks;
};

const parsePoliciesHtml = (html?: string | null): PolicySection[] => {
  if (!html || !String(html).trim()) return [];
  const raw = String(html);

  // Split top-level block elements (<h1..6>, <p>, <ul>, <ol>, <table>) cleanly
  const elementRegex =
    /(<h[1-6][^>]*>[\s\S]*?<\/h[1-6]>|<p[^>]*>[\s\S]*?<\/p>|<ul[\s\S]*?<\/ul>|<ol[\s\S]*?<\/ol>|<table[\s\S]*?<\/table>)/gi;

  const elements = raw.match(elementRegex);
  if (!elements || elements.length === 0) {
    const plain = stripWithLineBreaks(raw);
    return plain
      ? [{ title: 'Terms & Conditions', blocks: [{ type: 'paragraph', text: plain }] }]
      : [];
  }

  const sections: Array<{ title: string; contentHtml: string }> = [];
  let current: { title: string; contentHtml: string } = {
    title: '',
    contentHtml: '',
  };

  elements.forEach(el => {
    let isHeading = false;
    let titleText = '';

    if (/^<h[1-6]/i.test(el)) {
      isHeading = true;
      titleText = stripTags(el);
    } else if (/^<p/i.test(el)) {
      const inner = el.replace(/^<p[^>]*>|<\/p>$/gi, '').trim();
      const strongOnlyMatch = inner.match(
        /^(?:<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>)$/i
      );
      if (strongOnlyMatch) {
        const candidate = stripTags(strongOnlyMatch[1]);
        if (candidate) {
          isHeading = true;
          titleText = candidate;
        }
      } else {
        // Legacy format: <p>Our Hotels :</p>, <p>Booking & Cancellations:</p>
        const plainP = stripTags(inner);
        if (
          plainP &&
          plainP.length <= 75 &&
          /:$/.test(plainP) &&
          !plainP.includes('.')
        ) {
          isHeading = true;
          titleText = plainP;
        }
      }
    }

    if (isHeading) {
      const cleanTitle = titleText.replace(/\s*:\s*$/, '').trim();
      const lower = cleanTitle.toLowerCase();

      // Skip standalone wrapper headings when empty (matches browser parsedPolicies)
      if (
        (lower === 'more details' || lower === 'terms & conditions') &&
        !current.contentHtml.trim() &&
        !current.title
      ) {
        return;
      }

      if (current.title || current.contentHtml.trim()) {
        if (
          !(
            current.title.toLowerCase() === 'more details' &&
            !current.contentHtml.trim()
          )
        ) {
          sections.push({ ...current });
        }
      }

      current = { title: cleanTitle, contentHtml: '' };
    } else {
      current.contentHtml += el;
    }
  });

  if (current.title || current.contentHtml.trim()) {
    sections.push(current);
  }

  return sections
    .map(sec => ({
      title: sec.title || 'Terms & Policies',
      blocks: parseContentBlocks(sec.contentHtml),
    }))
    .filter(sec => sec.blocks.length > 0);
};

const getSectionStyle = (title: string) => {
  const t = title.toLowerCase();
  if (t.includes('hotel')) {
    return {
      lib: 'ion' as const,
      icon: 'business-outline',
      bg: '#FDF1E6',
      color: C.primary,
    };
  }
  if (t.includes('bus') || t.includes('transport')) {
    return {
      lib: 'ion' as const,
      icon: 'bus-outline',
      bg: '#FDF1E6',
      color: C.primary,
    };
  }
  if (t.includes('food') || t.includes('meal')) {
    return {
      lib: 'ion' as const,
      icon: 'restaurant-outline',
      bg: '#FDF1E6',
      color: C.primary,
    };
  }
  if (t.includes('luggage')) {
    return {
      lib: 'mci' as const,
      icon: 'bag-suitcase-outline',
      bg: '#FDF1E6',
      color: C.primary,
    };
  }
  if (t.includes('manager') || t.includes('leader')) {
    return {
      lib: 'feather' as const,
      icon: 'user',
      bg: '#FDF1E6',
      color: C.primary,
    };
  }
  if (t.includes('circumstances') || t.includes('unavoidable')) {
    return {
      lib: 'feather' as const,
      icon: 'alert-triangle',
      bg: '#FCECEB',
      color: '#D33A2C',
    };
  }
  if (t.includes('not included') || t.includes('exclude')) {
    return {
      lib: 'feather' as const,
      icon: 'clipboard',
      bg: '#FDF1E6',
      color: C.primary,
    };
  }
  if (t.includes('complaint')) {
    return {
      lib: 'feather' as const,
      icon: 'message-circle',
      bg: '#FDF1E6',
      color: C.primary,
    };
  }
  if (t.includes('booking') || t.includes('cancel')) {
    return {
      lib: 'feather' as const,
      icon: 'file-text',
      bg: '#FDF1E6',
      color: C.primary,
    };
  }
  if (t.includes('online')) {
    return {
      lib: 'feather' as const,
      icon: 'globe',
      bg: '#FDF1E6',
      color: C.primary,
    };
  }
  return {
    lib: 'feather' as const,
    icon: 'info',
    bg: '#FDF1E6',
    color: C.primary,
  };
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

export default function PackageCancellationScreen({ navigation, route }: any) {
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

  const parsedPolicies = useMemo(
    () => parsePoliciesHtml(activeDetails?.moreDetails),
    [activeDetails?.moreDetails]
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
          <Text style={styles.subHeaderTitle}>Cancellation</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Top Title Section */}
        <View style={styles.heroSection}>
          <Text style={styles.overline}>{overlineText}</Text>
          <Text style={styles.pageTitle}>Terms & policies</Text>
          <Text style={styles.pageSubtitle}>
            Read the travel terms and cancellation conditions before you book.
          </Text>
        </View>

        {isPackageDetailsLoading && !activeDetails ? (
          <View style={styles.loadingCard}>
            <ActivityIndicator size="large" color={C.primary} />
            <Text style={styles.loadingText}>Loading terms & policies...</Text>
          </View>
        ) : parsedPolicies.length === 0 ? (
          <View style={styles.card}>
            <Text style={styles.emptyText}>No details available.</Text>
          </View>
        ) : (
          <View style={styles.cardsStack}>
            {parsedPolicies.map((section, idx) => {
              const secStyle = getSectionStyle(section.title);
              return (
                <View key={`${section.title}-${idx}`} style={styles.card}>
                  <View style={styles.cardHeader}>
                    <View
                      style={[
                        styles.iconBadge,
                        { backgroundColor: secStyle.bg },
                      ]}
                    >
                      {secStyle.lib === 'ion' ? (
                        <Ionicons
                          name={secStyle.icon as any}
                          size={18}
                          color={secStyle.color}
                        />
                      ) : secStyle.lib === 'mci' ? (
                        <MaterialCommunityIcons
                          name={secStyle.icon as any}
                          size={18}
                          color={secStyle.color}
                        />
                      ) : (
                        <Feather
                          name={secStyle.icon as any}
                          size={17}
                          color={secStyle.color}
                        />
                      )}
                    </View>
                    <Text style={styles.cardTitle}>{section.title}</Text>
                  </View>

                  <View style={styles.blocksGroup}>
                    {section.blocks.map((block, bIdx) => {
                      if (block.type === 'bullet') {
                        return (
                          <View key={bIdx} style={styles.bulletRow}>
                            <View style={styles.bulletDot} />
                            <Text style={styles.bodyText}>{block.text}</Text>
                          </View>
                        );
                      }
                      if (block.type === 'table' && block.rows) {
                        return (
                          <View key={bIdx} style={styles.tableBox}>
                            {block.rows.map((row, rIdx) => (
                              <View
                                key={rIdx}
                                style={[
                                  styles.tableRow,
                                  rIdx === 0 && styles.tableHeaderRow,
                                  rIdx > 0 && styles.tableRowBorder,
                                ]}
                              >
                                {row.map((cell, cIdx) => (
                                  <Text
                                    key={cIdx}
                                    style={[
                                      styles.tableCell,
                                      rIdx === 0 && styles.tableHeaderCell,
                                      cIdx > 0 && { textAlign: 'right' },
                                    ]}
                                  >
                                    {cell}
                                  </Text>
                                ))}
                              </View>
                            ))}
                          </View>
                        );
                      }
                      return (
                        <Text key={bIdx} style={styles.bodyText}>
                          {block.text}
                        </Text>
                      );
                    })}
                  </View>
                </View>
              );
            })}
          </View>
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
  cardsStack: {
    gap: 14,
  },
  card: {
    backgroundColor: '#fff',
    borderRadius: 18,
    borderWidth: 1,
    borderColor: C.border,
    padding: 18,
    ...shadow,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 14,
  },
  iconBadge: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    flex: 1,
    fontSize: 16.5,
    fontWeight: '700',
    color: C.text,
    marginLeft: 12,
  },
  blocksGroup: {
    gap: 10,
  },
  bulletRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  bulletDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: C.primary,
    marginTop: 7,
    marginRight: 10,
  },
  bodyText: {
    flex: 1,
    fontSize: 13.5,
    color: C.textSoft,
    lineHeight: 20,
  },
  tableBox: {
    borderRadius: 10,
    borderWidth: 1,
    borderColor: C.borderSoft,
    overflow: 'hidden',
    backgroundColor: '#FAF7F3',
  },
  tableRow: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  tableHeaderRow: {
    backgroundColor: '#F3ECE4',
  },
  tableRowBorder: {
    borderTopWidth: 1,
    borderTopColor: C.borderSoft,
  },
  tableCell: {
    flex: 1,
    fontSize: 13,
    color: C.textSoft,
  },
  tableHeaderCell: {
    fontWeight: '700',
    color: C.text,
  },
  emptyText: {
    fontSize: 13.5,
    color: C.muted,
  },
});


// @ts-nocheck
import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import {
  ActivityIndicator,
  Alert,
  Linking,
  NativeModules,
  Platform,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Feather from 'react-native-vector-icons/Feather';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { WebView } from 'react-native-webview';
import api, { FILE_PATH } from '../../../../utils/axiosConfig';
import { C } from '../../components/theme';

interface ViewItineraryPdfScreenProps {
  navigation: any;
  route: any;
}

export const ViewItineraryPdfScreen: React.FC<ViewItineraryPdfScreenProps> = ({
  navigation,
  route,
}) => {
  const { packageId, packageData, packageTitle } = route.params || {};
  const webViewRef = useRef<WebView>(null);

  const [itinerary, setItinerary] = useState<any>(packageData || null);
  const [loading, setLoading] = useState<boolean>(!packageData?.dayDetails);
  const [error, setError] = useState<string | null>(null);

  const activeId = packageId || packageData?.id;

  // Fetch full details if not already passed or if dayDetails missing
  const fetchDetails = useCallback(async () => {
    if (!activeId) {
      setError('Package ID not found');
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await api.get(`customer-api/tour/package-details/${activeId}`);
      if (res.data?.success && res.data?.data) {
        setItinerary(res.data.data);
      } else if (res.data) {
        setItinerary(res.data);
      } else {
        setError('Itinerary details not found');
      }
    } catch (err: any) {
      console.log('Error fetching package details for PDF:', err);
      // Fallback to passed packageData if available
      if (packageData) {
        setItinerary(packageData);
      } else {
        setError(err?.response?.data?.msg || err?.message || 'Failed to load itinerary details');
      }
    } finally {
      setLoading(false);
    }
  }, [activeId, packageData]);

  useEffect(() => {
    if (!itinerary?.dayDetails || itinerary.dayDetails.length === 0) {
      fetchDetails();
    } else {
      setLoading(false);
    }
  }, [fetchDetails, itinerary]);

  // PAX rates parsing
  const { paxRates, nights, days } = useMemo(() => {
    const data = itinerary || {};
    let _pax = [0, 0, 0, 0, [0, 0, 0, 0]];
    try {
      if (data.pax) {
        const parsed = typeof data.pax === 'string' ? JSON.parse(data.pax) : data.pax;
        if (Array.isArray(parsed)) _pax = parsed;
      }
    } catch (e) {
      console.log('PAX parse error:', e);
    }

    let pax4 = [0, 0, 0, 0];
    if (Array.isArray(_pax[4])) {
      pax4 = _pax[4];
    } else if (typeof _pax[4] === 'string') {
      pax4 = _pax[4].split(',').map(Number);
    }

    const cost2Pax = Number(_pax[1] || 0) + Number(pax4[0] || 0) + Number(_pax[2] || 0);
    const perPax2 = Math.round(cost2Pax / 2);

    const cost4Pax = Number(_pax[1] || 0) * 2 + Number(pax4[1] || 0) + Number(_pax[2] || 0);
    const perPax4 = Math.round(cost4Pax / 4);

    const cost6Pax = Number(_pax[1] || 0) * 3 + Number(pax4[2] || 0) + Number(_pax[2] || 0);
    const perPax6 = Math.round(cost6Pax / 6);

    const cost8Pax = Number(_pax[1] || 0) * 4 + Number(pax4[3] || 0) + Number(_pax[2] || 0);
    const perPax8 = Math.round(cost8Pax / 8);

    return {
      paxRates: {
        cost2Pax,
        perPax2,
        cost4Pax,
        perPax4,
        cost6Pax,
        perPax6,
        cost8Pax,
        perPax8,
      },
      nights: data.noOfNights || data.totalNights || Math.max((data.dayDetails?.length || 1) - 1, 0),
      days: data.noOfDays || data.totalDays || data.dayDetails?.length || 1,
    };
  }, [itinerary]);

  // Generate full HTML matching ViewItineraryPdfCustomer
  const generateHtml = useCallback(() => {
    const data = itinerary || {};
    const baseFileUrl = (FILE_PATH || 'https://crm.srijontours.com/images/').replace(/\/$/, '') + '/';

    const bannerImg = data.thumbnail
      ? (data.thumbnail.startsWith('http') ? data.thumbnail : `${baseFileUrl}${data.thumbnail}`)
      : 'https://crm.srijontours.com/images/default-tour.jpg';

    const logoImg = `${baseFileUrl}pdf/images/srijon-tour-and-travels-logo4_1.png`;

    const dayDetails = Array.isArray(data.dayDetails)
      ? [...data.dayDetails].sort((a: any, b: any) => (a.day || 0) - (b.day || 0))
      : [];

    const daySummariesHtml = dayDetails
      .map(
        (day: any, idx: number) => `
        <div style="padding: 5px 10px; margin-bottom: 6px;">
          <div style="display: flex; align-items: center;">
            <div style="color: #fff; background-color: #f36621; border-radius: 30px; font-size: 13px; font-weight: bold; padding: 6px 16px; white-space: nowrap; flex-shrink: 0;">
              DAY ${idx + 1}
            </div>
            <div style="margin-left: 12px; background-color: #f4f6f8; border-radius: 30px; padding: 7px 18px; font-weight: bold; font-size: 13px; flex: 1; line-height: 1.4; color: #1e293b;">
              ${day.title || 'Sightseeing & Activities'}
            </div>
          </div>
        </div>
      `
      )
      .join('');

    const dayPlansHtml = dayDetails
      .map((day: any, idx: number) => {
        const plan = Array.isArray(day.plan) ? day.plan : [];
        const dayThumb = day.thumbnail
          ? (day.thumbnail.startsWith('http') ? day.thumbnail : `${baseFileUrl}${day.thumbnail}`)
          : null;

        const planItemsHtml = plan
          .map((a: any) => {
            const field = a.field || 'service';
            const iconUrl = `${baseFileUrl}pdf/images/${field}.png`;
            const otherText = a.others?.[0] || a.detail || a.name || '';
            const tag =
              field === 'transport'
                ? a.isAC === true
                  ? '(AC)'
                  : '(Non-AC)'
                : field === 'hotel'
                ? a.mealPlan
                  ? `(${a.mealPlan})`
                  : ''
                : '';

            return `
            <div style="margin-bottom: 8px;">
              <div style="color: #f36621; font-weight: bold; font-size: 13.5px; display: flex; align-items: center; gap: 6px;">
                <img style="width: 14px; height: 14px; object-fit: contain;" src="${iconUrl}" onerror="this.style.display='none'" alt="" />
                <span>${field.charAt(0).toUpperCase() + field.slice(1)}</span>
              </div>
              <div style="margin-top: 3px; font-size: 12px; padding-left: 20px; color: #334155;">
                ${otherText} ${tag}
              </div>
            </div>
          `;
          })
          .join('');

        return `
        <div style="page-break-inside: avoid; break-inside: avoid; margin-top: 14px;">
          <div style="background-color: #f4f6f8; padding: 18px; border-radius: 8px; margin-bottom: 14px;">
            <div style="display: flex; justify-content: space-between; gap: 16px;">
              <div style="flex: 1;">
                <div style="margin-bottom: 6px;">
                  <span style="color: #fff; display: inline-block; padding: 4px 12px; background-color: #f36621; font-weight: bold; border-radius: 4px; font-size: 12px;">
                    DAY ${idx + 1}
                  </span>
                </div>
                <h3 style="font-size: 14.5px; line-height: 20px; font-weight: bold; margin-top: 6px; margin-bottom: 6px; color: #0f172a;">
                  ${day.title || ''}
                </h3>
                <p style="text-align: justify; font-size: 11.5px; margin-top: 4px; margin-bottom: 8px; line-height: 18px; color: #475569;">
                  ${day.description || ''}
                </p>
              </div>
              ${
                dayThumb
                  ? `
                <img src="${dayThumb}" style="width: 160px; height: 130px; object-fit: cover; border-radius: 6px; flex-shrink: 0;" alt="Day ${idx + 1}" onerror="this.style.display='none'" />
              `
                  : ''
              }
            </div>

            ${
              plan.length > 0
                ? `
              <div style="margin-top: 14px; padding-top: 12px; border-top: 1px dashed #cbd5e1;">
                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 12px;">
                  ${planItemsHtml}
                </div>
              </div>
            `
                : ''
            }
          </div>
        </div>
      `;
      })
      .join('');

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="utf-8" />
        <meta name="viewport" content="width=900, initial-scale=0.42, maximum-scale=2.0, user-scalable=yes">
        <title>${data.tourName || packageTitle || 'Itinerary'}</title>
        <style>
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            background-color: #f8fafc;
            color: #0f172a;
            padding: 10px;
          }
          #itinerary-container {
            width: 880px;
            margin: 0 auto;
            background: #ffffff;
            box-shadow: 0 4px 14px rgba(0,0,0,0.08);
            border-radius: 8px;
            overflow: hidden;
          }
          .header-banner {
            width: 100%;
            height: 320px;
            position: relative;
            overflow: hidden;
            background: #1e293b;
          }
          .header-banner img.bg {
            position: absolute;
            top: 0; left: 0;
            width: 100%; height: 100%;
            object-fit: cover;
            z-index: 1;
          }
          .header-banner img.logo {
            width: 160px;
            position: absolute;
            top: 18px; left: 18px;
            z-index: 10;
            filter: drop-shadow(0 2px 4px rgba(0,0,0,0.5));
          }
          .header-banner .tour-badge {
            background-color: rgba(0, 0, 0, 0.75);
            padding: 10px 20px;
            font-size: 22px;
            font-weight: 700;
            position: absolute;
            bottom: 12px; left: 0px;
            z-index: 10;
            color: #ffffff;
            border-radius: 0px 10px 10px 0px;
            backdrop-filter: blur(4px);
          }
          .section-pad {
            padding: 18px 20px;
          }
          .rates-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 10px;
            text-align: center;
            margin-top: 8px;
          }
          .rate-box {
            background-color: #f4f6f8;
            border-radius: 10px;
            padding: 10px 14px;
            font-size: 13.5px;
            font-weight: 700;
            color: #0f172a;
          }
          .query-card {
            text-align: center;
            padding: 24px 20px;
            padding-top: 36px;
            background-color: #f4f6f8;
            border-radius: 12px;
            position: relative;
            margin-top: 40px;
            margin-bottom: 20px;
          }
          .query-badge {
            color: #fff;
            font-size: 18px;
            font-weight: 800;
            border: 3.5px solid #f4f6f8;
            background-color: #f36621;
            padding: 8px 24px;
            border-radius: 10px;
            position: absolute;
            left: 50%;
            transform: translateX(-50%);
            top: -24px;
            box-shadow: 0 4px 8px rgba(243, 102, 33, 0.3);
          }
          @media print {
            @page { size: A4; margin: 6mm; }
            body { background: #fff; padding: 0; }
            #itinerary-container { box-shadow: none; border-radius: 0; width: 100%; }
          }
        </style>
      </head>
      <body>
        <div id="itinerary-container">
          <!-- HEADER BANNER -->
          <div class="header-banner">
            <img class="bg" src="${bannerImg}" onerror="this.src='https://crm.srijontours.com/images/banner.png'" alt="Banner" />
            <img class="logo" src="${logoImg}" onerror="this.style.display='none'" alt="Logo" />
            <div class="tour-badge">${data.tourName || packageTitle || 'Tour Itinerary'}</div>
          </div>

          <!-- INTRO SECTION -->
          <div class="section-pad">
            <p style="font-size: 13px; margin-bottom: 8px; color: #334155;">Respected Sir / Madam,</p>
            <p style="font-size: 13px; margin-bottom: 12px; line-height: 20px; color: #334155;">
              Greetings from <strong style="color: #f36621;">SINGDHA SRIJON TOURS PVT. LTD.</strong> !!! You are invited to join our tour with full luxury and premium experience.
            </p>
            ${
              data.description
                ? `
              <div style="font-size: 12.5px; line-height: 20px; text-align: justify; color: #475569; margin-bottom: 16px;">
                ${data.description}
              </div>
            `
                : ''
            }

            <!-- DAY SUMMARIES -->
            <div style="margin-top: 10px; margin-bottom: 10px;">
              ${daySummariesHtml}
            </div>

            <!-- DETAILED DAY PLANS -->
            <div style="margin-top: 16px;">
              ${dayPlansHtml}
            </div>

            <!-- RATES SECTION -->
            <div style="page-break-inside: avoid; break-inside: avoid; margin-top: 20px;">
              <div style="background-color: #f36621; color: #fff; font-size: 15px; font-weight: 800; padding: 12px; text-align: center; border-radius: 30px; letter-spacing: 0.5px;">
                RATE: ${nights} NIGHTS / ${days} DAYS
              </div>

              <!-- 2 PAX -->
              <div class="rates-grid">
                <div class="rate-box">2 PAX: ₹${paxRates.cost2Pax.toLocaleString('en-IN')}</div>
                <div class="rate-box">PER PAX: ₹${paxRates.perPax2.toLocaleString('en-IN')}</div>
              </div>

              <!-- 4 PAX -->
              <div class="rates-grid">
                <div class="rate-box">4 PAX: ₹${paxRates.cost4Pax.toLocaleString('en-IN')}</div>
                <div class="rate-box">PER PAX: ₹${paxRates.perPax4.toLocaleString('en-IN')}</div>
              </div>

              <!-- 6 PAX -->
              <div class="rates-grid">
                <div class="rate-box">6 PAX: ₹${paxRates.cost6Pax.toLocaleString('en-IN')}</div>
                <div class="rate-box">PER PAX: ₹${paxRates.perPax6.toLocaleString('en-IN')}</div>
              </div>

              <!-- 8 PAX -->
              <div class="rates-grid">
                <div class="rate-box">8 PAX: ₹${paxRates.cost8Pax.toLocaleString('en-IN')}</div>
                <div class="rate-box">PER PAX: ₹${paxRates.perPax8.toLocaleString('en-IN')}</div>
              </div>
            </div>

            <!-- FOOTER QUERY SECTION -->
            <div class="query-card">
              <div class="query-badge">For Any Further Query</div>
              <h3 style="font-size: 17px; font-weight: 800; margin-bottom: 10px; color: #0f172a;">
                SINGDHA SRIJON TOURS PVT. LTD.
              </h3>
              <p style="font-size: 13px; line-height: 20px; color: #475569;">
                <strong>Email:</strong> support@srijontours.com
              </p>
              <p style="font-size: 13px; line-height: 20px; color: #475569;">
                <strong>Landline:</strong> 03482 256044/45 &nbsp;|&nbsp; <strong>Mobile:</strong> +91 9083206497 &nbsp;|&nbsp; <strong>Web:</strong> www.srijontours.com
              </p>
              <p style="font-size: 13px; line-height: 20px; color: #475569; margin-top: 4px;">
                89, Rabindranath Tagore Road, Laldighi, Berhampore, Murshidabad, Pin- 742101 (WB), India
              </p>
            </div>
          </div>
        </div>
      </body>
      </html>
    `;
  }, [itinerary, packageTitle, paxRates, nights, days]);

  // Handle Print or Download PDF
  const handlePrintOrDownload = async () => {
    const jobName = `Itinerary_${itinerary?.tourName || packageTitle || activeId || 'Tour'}`;
    const htmlContent = generateHtml();

    if (
      NativeModules.RNPrintModule &&
      typeof NativeModules.RNPrintModule.printHtml === 'function'
    ) {
      try {
        await NativeModules.RNPrintModule.printHtml(htmlContent, jobName);
        return;
      } catch (err) {
        console.log('Native print error:', err);
      }
    }

    // Try injecting print into WebView
    webViewRef.current?.injectJavaScript('window.print(); true;');

    Alert.alert(
      'Print / Save PDF',
      'Choose how you would like to save or share this itinerary:',
      [
        {
          text: 'Share Details',
          onPress: async () => {
            try {
              await Share.share({
                title: itinerary?.tourName || packageTitle || 'Tour Itinerary',
                message: `Itinerary: ${itinerary?.tourName || packageTitle}\nDuration: ${nights} Nights / ${days} Days\nView Online: https://crm.srijontours.com/view-pdf-tour/${activeId}`,
              });
            } catch (sErr) {
              console.log('Share error:', sErr);
            }
          },
        },
        {
          text: 'Open in Browser',
          onPress: () => {
            Linking.openURL(`https://crm.srijontours.com/view-pdf-tour/${activeId}`).catch(() => {
              Alert.alert('Cannot Open', 'Unable to open link in browser.');
            });
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleOpenBrowser = () => {
    if (!activeId) return;
    Linking.openURL(`https://crm.srijontours.com/view-pdf-tour/${activeId}`).catch(() => {
      Alert.alert('Cannot Open', 'Unable to open browser.');
    });
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Header */}
      <View style={styles.topNav}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          activeOpacity={0.7}
          style={styles.backBtn}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Feather name="arrow-left" size={20} color="#1E293B" />
        </TouchableOpacity>

        <View style={styles.navTitleContainer}>
          <Text style={styles.navTitle} numberOfLines={1}>
            {itinerary?.tourName || packageTitle || 'Itinerary Preview'}
          </Text>
          <Text style={styles.navSubTitle} numberOfLines={1}>
            {nights} Nights / {days} Days · PDF Preview
          </Text>
        </View>

        <View style={styles.actionsRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleOpenBrowser}
            style={styles.browserBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Feather name="external-link" size={17} color="#475569" />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handlePrintOrDownload}
            style={styles.printBtn}
          >
            <Feather name="printer" size={15} color="#FFFFFF" style={{ marginRight: 5 }} />
            <Text style={styles.printBtnText}>PDF</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Main Content */}
      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={C.primary} />
          <Text style={styles.loadingText}>Generating PDF Preview...</Text>
        </View>
      ) : error && !itinerary ? (
        <View style={styles.centerBox}>
          <Ionicons name="alert-circle-outline" size={48} color="#EF4444" />
          <Text style={styles.errorTitle}>Unable to Load Itinerary</Text>
          <Text style={styles.errorSub}>{error}</Text>
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={fetchDetails}
            style={styles.retryBtn}
          >
            <Text style={styles.retryBtnText}>Retry</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <WebView
          ref={webViewRef}
          source={{ html: generateHtml() }}
          originWhitelist={['*']}
          style={styles.webView}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          scalesPageToFit={Platform.OS === 'android'}
          startInLoadingState={true}
          renderLoading={() => (
            <View style={styles.centerBox}>
              <ActivityIndicator size="large" color={C.primary} />
              <Text style={styles.loadingText}>Loading Preview...</Text>
            </View>
          )}
        />
      )}
    </View>
  );
};

export default ViewItineraryPdfScreen;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: Platform.OS === 'android' ? Math.max(StatusBar.currentHeight || 0, 36) + 16 : 16,
    paddingBottom: 14,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navTitleContainer: {
    flex: 1,
    marginLeft: 12,
    marginRight: 8,
  },
  navTitle: {
    fontSize: 15.5,
    fontWeight: '700',
    color: '#0F172A',
  },
  navSubTitle: {
    fontSize: 11.5,
    color: '#64748B',
    marginTop: 2,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  browserBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  printBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EA580C',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    elevation: 2,
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
  },
  printBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#FFFFFF',
  },
  loadingText: {
    marginTop: 12,
    fontSize: 13.5,
    fontWeight: '600',
    color: '#EA580C',
  },
  errorTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0F172A',
    marginTop: 10,
  },
  errorSub: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 16,
  },
  retryBtn: {
    backgroundColor: '#EA580C',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 13.5,
  },
  webView: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
});

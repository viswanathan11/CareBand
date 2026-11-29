import React, { useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Image,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Droplet,
  Mail,
  Phone,
  User,
  Users,
} from 'lucide-react-native';
import {
  InputRowCard,
  PrimaryButton,
  ScreenContainer,
  ScreenHeader,
} from '../../components';
import { cardShadow, colors, radii, spacing } from '../../theme';
import { RootStackParamList } from '../../types/navigation';
import { carebandApi } from '../../services/api/carebandApi';
import { useAppContext } from '../../store/AppContext';

type Props = NativeStackScreenProps<RootStackParamList, 'PersonalInfo'>;

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const GENDER_OPTIONS = ['Male', 'Female', 'Other', 'Prefer not to say'];

function formatDisplayDate(year: number, month: number, day: number): string {
  return `${String(day).padStart(2, '0')} ${SHORT_MONTHS[month]} ${year}`;
}

function toIsoDate(dateStr: string): string | undefined {
  if (!dateStr) {
    return undefined;
  }
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) {
    return undefined;
  }
  const y = parsed.getFullYear();
  const m = String(parsed.getMonth() + 1).padStart(2, '0');
  const d = String(parsed.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseInitialDate(dateStr?: string | null): {
  year: number;
  month: number;
  day: number | null;
} {
  if (dateStr) {
    const parsed = new Date(dateStr);
    if (!Number.isNaN(parsed.getTime())) {
      return {
        year: parsed.getFullYear(),
        month: parsed.getMonth(),
        day: parsed.getDate(),
      };
    }
  }
  return { year: 2000, month: 0, day: null };
}

export const PersonalInfoScreen: React.FC<Props> = ({ navigation }) => {
  const { user, personalProfile, setPersonalProfile } = useAppContext();

  const [fullName, setFullName] = useState(
    personalProfile.fullName || user?.name || '',
  );
  const email = user?.email || '';
  const [dob, setDob] = useState(personalProfile.dateOfBirth || '');
  const [gender, setGender] = useState(personalProfile.gender || '');
  const [bloodGroup, setBloodGroup] = useState(
    personalProfile.bloodGroup || '',
  );
  const [phone, setPhone] = useState(
    personalProfile.phone || user?.phone || '',
  );
  const [saving, setSaving] = useState(false);

  // Calendar modal state
  const initialCal = parseInitialDate(personalProfile.dateOfBirth);
  const [calendarVisible, setCalendarVisible] = useState(false);
  const [calYear, setCalYear] = useState(initialCal.year);
  const [calMonth, setCalMonth] = useState(initialCal.month);
  const [selectedDay, setSelectedDay] = useState<number | null>(initialCal.day);
  const [yearPickerMode, setYearPickerMode] = useState(false);

  // Gender modal state
  const [genderModalVisible, setGenderModalVisible] = useState(false);

  useEffect(() => {
    if (!fullName && (personalProfile.fullName || user?.name)) {
      setFullName(personalProfile.fullName || user?.name || '');
    }
    if (!dob && personalProfile.dateOfBirth) {
      setDob(personalProfile.dateOfBirth);
      const parsed = parseInitialDate(personalProfile.dateOfBirth);
      setCalYear(parsed.year);
      setCalMonth(parsed.month);
      setSelectedDay(parsed.day);
    }
    if (!gender && personalProfile.gender) {
      setGender(personalProfile.gender);
    }
    if (!bloodGroup && personalProfile.bloodGroup) {
      setBloodGroup(personalProfile.bloodGroup);
    }
    if (!phone && (personalProfile.phone || user?.phone)) {
      setPhone(personalProfile.phone || user?.phone || '');
    }
  }, [
    personalProfile.fullName,
    personalProfile.dateOfBirth,
    personalProfile.gender,
    personalProfile.bloodGroup,
    personalProfile.phone,
    user?.name,
    user?.phone,
    fullName,
    dob,
    gender,
    bloodGroup,
    phone,
  ]);

  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    const list: number[] = [];
    for (let y = currentYear; y >= 1920; y -= 1) {
      list.push(y);
    }
    return list;
  }, []);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(calYear, calMonth, 1).getDay();
    const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
    const cells: Array<number | null> = [];
    for (let i = 0; i < firstDayOfMonth; i += 1) {
      cells.push(null);
    }
    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push(d);
    }
    return cells;
  }, [calYear, calMonth]);

  const handlePrevMonth = () => {
    if (calMonth === 0) {
      setCalMonth(11);
      setCalYear(y => y - 1);
    } else {
      setCalMonth(m => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (calMonth === 11) {
      setCalMonth(0);
      setCalYear(y => y + 1);
    } else {
      setCalMonth(m => m + 1);
    }
  };

  const handleSelectDay = (day: number) => {
    setSelectedDay(day);
    setDob(formatDisplayDate(calYear, calMonth, day));
    setCalendarVisible(false);
    setYearPickerMode(false);
  };

  const handleNext = async () => {
    setSaving(true);
    const updated = {
      ...personalProfile,
      fullName: fullName.trim(),
      dateOfBirth: dob.trim(),
      gender: gender.trim(),
      bloodGroup: bloodGroup.trim(),
      phone: phone.trim(),
    };
    setPersonalProfile(updated);

    try {
      await carebandApi.updateProfile({
        name: updated.fullName,
        dateOfBirth: toIsoDate(updated.dateOfBirth),
        gender: updated.gender || undefined,
        bloodGroup: updated.bloodGroup || undefined,
        phone: updated.phone || undefined,
      });
    } catch {
      // Offline fallback
    } finally {
      setSaving(false);
      navigation.navigate('MedicalInfo');
    }
  };

  return (
    <ScreenContainer scrollable>
      <ScreenHeader
        title="Personal Information"
        subtitle="Tell us about yourself"
        onBack={() => navigation.goBack()}
      />

      <View style={styles.avatarContainer}>
        {user?.avatarUrl ? (
          <Image source={{ uri: user.avatarUrl }} style={styles.avatarImage} />
        ) : (
          <View style={styles.avatarPlaceholder}>
            <User size={38} color={colors.primary} />
          </View>
        )}
      </View>

      <View style={styles.form}>
        <InputRowCard
          icon={<User size={19} color={colors.primary} />}
          label="Full Name"
          value={fullName}
          onChangeText={setFullName}
          placeholder="Enter full name"
        />

        <InputRowCard
          icon={<Mail size={19} color={colors.primary} />}
          label="Email"
          value={email}
          editable={false}
          placeholder="Email address"
        />

        <InputRowCard
          icon={<Calendar size={19} color={colors.primary} />}
          label="Date of Birth"
          value={dob}
          placeholder="Select date of birth"
          editable={false}
          showChevron
          onPress={() => {
            setYearPickerMode(false);
            setCalendarVisible(true);
          }}
        />

        <InputRowCard
          icon={<Users size={19} color={colors.primary} />}
          label="Gender"
          value={gender}
          placeholder="Select gender"
          editable={false}
          showChevron
          onPress={() => setGenderModalVisible(true)}
        />

        <InputRowCard
          icon={<Droplet size={19} color={colors.primary} />}
          label="Blood Group"
          value={bloodGroup}
          onChangeText={setBloodGroup}
          placeholder="Enter blood group"
        />

        <InputRowCard
          icon={<Phone size={19} color={colors.primary} />}
          label="Phone Number"
          value={phone}
          onChangeText={setPhone}
          placeholder="Enter phone number"
          keyboardType="phone-pad"
        />
      </View>

      <View style={styles.footer}>
        <PrimaryButton title="Next" onPress={handleNext} loading={saving} />
      </View>

      {/* Calendar Date of Birth Picker Modal */}
      <Modal
        visible={calendarVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCalendarVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.calendarCard}>
            <View style={styles.calendarHeader}>
              <TouchableOpacity
                onPress={handlePrevMonth}
                style={styles.navBtn}
                disabled={yearPickerMode}>
                <ChevronLeft
                  size={20}
                  color={yearPickerMode ? colors.border : colors.textMain}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.monthYearBtn}
                onPress={() => setYearPickerMode(prev => !prev)}>
                <Text style={styles.monthYearText}>
                  {MONTH_NAMES[calMonth]} {calYear}
                </Text>
                <Text style={styles.yearHint}>
                  {yearPickerMode ? 'Back to calendar' : 'Tap to change year'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={handleNextMonth}
                style={styles.navBtn}
                disabled={yearPickerMode}>
                <ChevronRight
                  size={20}
                  color={yearPickerMode ? colors.border : colors.textMain}
                />
              </TouchableOpacity>
            </View>

            {yearPickerMode ? (
              <FlatList
                data={years}
                keyExtractor={item => String(item)}
                numColumns={4}
                style={styles.yearList}
                renderItem={({ item }) => {
                  const isCurrent = item === calYear;
                  return (
                    <TouchableOpacity
                      style={[
                        styles.yearCell,
                        isCurrent && styles.yearCellActive,
                      ]}
                      onPress={() => {
                        setCalYear(item);
                        setYearPickerMode(false);
                      }}>
                      <Text
                        style={[
                          styles.yearText,
                          isCurrent && styles.yearTextActive,
                        ]}>
                        {item}
                      </Text>
                    </TouchableOpacity>
                  );
                }}
              />
            ) : (
              <>
                <View style={styles.weekRow}>
                  {WEEKDAYS.map(day => (
                    <Text key={day} style={styles.weekDayText}>
                      {day}
                    </Text>
                  ))}
                </View>

                <View style={styles.daysGrid}>
                  {calendarCells.map((day, idx) => {
                    if (day === null) {
                      return <View key={`empty-${idx}`} style={styles.dayCell} />;
                    }
                    const isSelected =
                      selectedDay === day &&
                      dob === formatDisplayDate(calYear, calMonth, day);
                    return (
                      <TouchableOpacity
                        key={`day-${day}`}
                        style={[
                          styles.dayCell,
                          isSelected && styles.dayCellSelected,
                        ]}
                        onPress={() => handleSelectDay(day)}>
                        <Text
                          style={[
                            styles.dayText,
                            isSelected && styles.dayTextSelected,
                          ]}>
                          {day}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </>
            )}

            <TouchableOpacity
              style={styles.modalCancelBtn}
              onPress={() => {
                setCalendarVisible(false);
                setYearPickerMode(false);
              }}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Gender Picker Modal */}
      <Modal
        visible={genderModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setGenderModalVisible(false)}>
        <View style={styles.modalBackdrop}>
          <View style={styles.genderCard}>
            <Text style={styles.genderTitle}>Select Gender</Text>
            {GENDER_OPTIONS.map(option => {
              const active = gender === option;
              return (
                <TouchableOpacity
                  key={option}
                  style={[
                    styles.genderOption,
                    active && styles.genderOptionActive,
                  ]}
                  onPress={() => {
                    setGender(option);
                    setGenderModalVisible(false);
                  }}>
                  <Text
                    style={[
                      styles.genderOptionText,
                      active && styles.genderOptionTextActive,
                    ]}>
                    {option}
                  </Text>
                </TouchableOpacity>
              );
            })}
            <TouchableOpacity
              style={styles.modalCancelBtn}
              onPress={() => setGenderModalVisible(false)}>
              <Text style={styles.modalCancelText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
};

const styles = StyleSheet.create({
  avatarContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    marginBottom: spacing.lg,
  },
  avatarImage: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 3,
    borderColor: colors.primary,
    backgroundColor: colors.secondaryBackground,
  },
  avatarPlaceholder: {
    width: 92,
    height: 92,
    borderRadius: 46,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.secondaryBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  form: {
    marginTop: spacing.xs,
  },
  footer: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingTop: spacing.xl,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 29, 26, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.lg,
  },
  calendarCard: {
    width: '100%',
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.md + 2,
    ...cardShadow,
  },
  calendarHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.secondaryBackground,
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthYearBtn: {
    alignItems: 'center',
  },
  monthYearText: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textMain,
  },
  yearHint: {
    fontSize: 11,
    color: colors.primary,
    marginTop: 2,
  },
  weekRow: {
    flexDirection: 'row',
    marginBottom: spacing.xs,
  },
  weekDayText: {
    width: '14.28%',
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.28%',
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 19,
  },
  dayCellSelected: {
    backgroundColor: colors.primary,
  },
  dayText: {
    fontSize: 14,
    color: colors.textMain,
    fontWeight: '500',
  },
  dayTextSelected: {
    color: colors.white,
    fontWeight: '700',
  },
  yearList: {
    maxHeight: 240,
  },
  yearCell: {
    flex: 1,
    paddingVertical: spacing.sm,
    margin: 4,
    borderRadius: radii.md,
    alignItems: 'center',
    backgroundColor: colors.secondaryBackground,
  },
  yearCellActive: {
    backgroundColor: colors.primary,
  },
  yearText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: colors.textMain,
  },
  yearTextActive: {
    color: colors.white,
  },
  genderCard: {
    width: '100%',
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.lg,
    ...cardShadow,
  },
  genderTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textMain,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  genderOption: {
    paddingVertical: spacing.md - 2,
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    backgroundColor: colors.secondaryBackground,
    marginBottom: spacing.sm,
    alignItems: 'center',
  },
  genderOptionActive: {
    backgroundColor: colors.primary,
  },
  genderOptionText: {
    fontSize: 14.5,
    fontWeight: '600',
    color: colors.textMain,
  },
  genderOptionTextActive: {
    color: colors.white,
  },
  modalCancelBtn: {
    marginTop: spacing.sm,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  modalCancelText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.textSecondary,
  },
});

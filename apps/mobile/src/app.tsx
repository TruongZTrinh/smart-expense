import React, { useEffect, useRef, useState } from "react";
import {
  Alert,
  Image,
  AccessibilityInfo,
  AppState,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import * as Crypto from "expo-crypto";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";
import * as Haptics from "expo-haptics";
import * as FileSystem from "expo-file-system/legacy";
import * as DocumentPicker from "expo-document-picker";
import * as Sharing from "expo-sharing";
import * as Notifications from "expo-notifications";
import {
  LayoutDashboard,
  ArrowLeftRight,
  ScanLine,
  ChartNoAxesCombined,
  Wallet,
  Settings,
  Plus,
  X,
  ShieldCheck,
  ArrowUpRight,
  ArrowDownLeft,
  ChevronDown,
  SlidersHorizontal,
} from "lucide-react-native";
import {
  monthOf,
  vietnamDate,
  balance,
  totals,
  categorySpend,
  categorize,
  duplicate,
  upsert,
  parseText,
  parseBankText,
  parseDocument,
  documentKinds,
  decodeItems,
  encodeItems,
  processRecurring,
  moneyText,
  translator,
  demoLedger,
  emptyLedger,
  LedgerSchema,
  AccountSchema,
  CategorySchema,
  RecurringSchema,
  BudgetSchema,
  seal,
  unseal,
  tokens,
  type Ledger,
  type Account,
  type Transaction,
  type CaptureDraft,
} from "@expense/core";
import CaptureNative from "native-smart-capture";
import { CsvPanel } from "./csv-panel";
import { CaptureWorkspace } from "./mobile-design";
import { openNativeVault, persistNative, closeNativeVault } from "./storage";
const id = () => Crypto.randomUUID();
type Editor =
  | "transaction"
  | "account"
  | "budget"
  | "recurring"
  | "category"
  | "rule"
  | "backup"
  | "restore"
  | null;
export function ExpenseApp() {
  const insets = useSafeAreaInsets();
  const [ledger, setLedger] = useState<Ledger | null>(null),
    [demo, setDemo] = useState(false),
    [tab, setTab] = useState("home"),
    [editor, setEditor] = useState<Editor>(null),
    [accountToEdit, setAccountToEdit] = useState<Account | undefined>(),
    [existing, setExisting] = useState<Transaction | undefined>(),
    [draft, setDraft] = useState<CaptureDraft | undefined>(),
    [busy, setBusy] = useState(false),
    [search, setSearch] = useState(""),
    [filter, setFilter] = useState("all"),
    [accountFilter, setAccountFilter] = useState("all"),
    [categoryFilter, setCategoryFilter] = useState("all"),
    [captureText, setCaptureText] = useState(""),
    [historyFilters, setHistoryFilters] = useState(false),
    [drafts, setDrafts] = useState<CaptureDraft[]>([]),
    [month, setMonth] = useState(monthOf(new Date().toISOString())),
    [reduceMotion, setReduceMotion] = useState(false),
    [message, setMessage] = useState("");
  const lRef = useRef(ledger);
  lRef.current = ledger;
  const demoRef = useRef(demo);
  demoRef.current = demo;
  const scheme = useColorScheme();
  const palette =
    tokens[ledger?.settings.theme ?? (scheme === "dark" ? "dark" : "light")];
  const s = styles(palette);
  const tr = translator(ledger?.settings.locale ?? "en"),
    m = (n: number) => moneyText(n, ledger?.settings.locale ?? "en");
  const showError = (e: unknown) =>
    Alert.alert(
      "Please check",
      e instanceof Error ? e.message : "Could not complete. Try again.",
    );
  async function commit(next: Ledger) {
    const valid = LedgerSchema.parse(next);
    if (!demoRef.current) await persistNative(valid);
    setLedger(valid);
  }
  const locked = useRef(false);
  const recognitionEpoch = useRef(0);
  const recognitionBusy = useRef(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setReduceMotion);
    const sub = AccessibilityInfo.addEventListener(
      "reduceMotionChanged",
      setReduceMotion,
    );
    return () => sub.remove();
  }, []);
  useEffect(() => {
    if (!ledger || !CaptureNative) return;
    const visible = ledger.settings.widgetEnabled && !demo;
    void CaptureNative.updateWidget(
      visible
        ? moneyText(
            totals(ledger.transactions, monthOf(new Date().toISOString()))
              .expense,
            ledger.settings.locale,
          )
        : null,
    ).catch(() => {});
  }, [ledger, demo]);
  async function lock() {
    if (locked.current) return;
    locked.current = true;
    recognitionEpoch.current++;
    CaptureNative?.cancelRecognition();
    setEditor(null);
    setExisting(undefined);
    setDraft(undefined);
    setDrafts([]);
    setCaptureText("");
    try {
      if (!demoRef.current) await closeNativeVault();
    } catch (e) {
      showError(e);
    } finally {
      setLedger(null);
      locked.current = false;
    }
  }
  useEffect(() => {
    let backgroundTimer: ReturnType<typeof setTimeout> | undefined;
    const sub = AppState.addEventListener("change", (state) => {
      if (state !== "active" && lRef.current && !demoRef.current) {
        clearTimeout(backgroundTimer);
        backgroundTimer = setTimeout(() => void lock(), 60000);
      }
      if (state === "active") {
        clearTimeout(backgroundTimer);
        if (lRef.current) void receiveShared();
      }
    });
    return () => {
      clearTimeout(backgroundTimer);
      sub.remove();
    };
  }, []);
  async function open() {
    setBusy(true);
    try {
      const value = processRecurring(
        await openNativeVault(),
        vietnamDate(new Date().toISOString()).slice(0, 10),
        id,
      );
      await persistNative(value);
      setDemo(false);
      demoRef.current = false;
      setLedger(value);
    } catch (e) {
      showError(e);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    const sub = CaptureNative?.addListener("onDocumentsShared", () => {
      if (lRef.current) void receiveShared();
    });
    return () => sub?.remove();
  }, []);
  async function receiveShared() {
    if (!CaptureNative || recognitionBusy.current) return;
    try {
      const uris = await CaptureNative.consumeSharedDocuments();
      if (uris.length) await recognizeDocuments(uris);
    } catch (e) {
      showError(e);
    }
  }
  useEffect(() => {
    if (ledger) void receiveShared();
  }, [Boolean(ledger)]);
  async function recognizeDocuments(uris: string[]) {
    if (!CaptureNative)
      throw Error(
        "Document recognition requires an Android development build.",
      );
    if (recognitionBusy.current) return;
    if (uris.length > 10) throw Error("Choose at most 10 documents");
    recognitionBusy.current = true;
    setBusy(true);
    setTab("scan");
    const epoch = ++recognitionEpoch.current;
    try {
      for (const uri of uris) {
        if (epoch !== recognitionEpoch.current) break;
        const text = await CaptureNative.readDocument(uri);
        if (epoch !== recognitionEpoch.current || !lRef.current) break;
        const candidate = parseDocument(text);
        setDrafts((prev) => [...prev, candidate]);
      }
    } catch (e) {
      if (epoch === recognitionEpoch.current) showError(e);
    } finally {
      recognitionBusy.current = false;
      setBusy(false);
    }
  }
  async function pickDocuments() {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ["application/pdf", "image/*"],
        multiple: true,
        copyToCacheDirectory: false,
      });
      if (!result.canceled)
        await recognizeDocuments(result.assets.map((a) => a.uri));
    } catch (e) {
      showError(e);
    }
  }
  async function pickImage(camera = false) {
    const owned: string[] = [];
    try {
      if (
        camera &&
        !(await ImagePicker.requestCameraPermissionsAsync()).granted
      )
        throw Error("Allow camera access in device settings.");
      const result = camera
        ? await ImagePicker.launchCameraAsync({ quality: 1 })
        : await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            allowsMultipleSelection: true,
            selectionLimit: 10,
            quality: 1,
          });
      if (!result.canceled) {
        // Only delete picker-created copies inside this app's cache; never delete provider originals.
        for (const a of result.assets)
          if (
            FileSystem.cacheDirectory &&
            a.uri.startsWith(FileSystem.cacheDirectory)
          )
            owned.push(a.uri);
        await recognizeDocuments(result.assets.map((a) => a.uri));
      }
    } catch (e) {
      showError(e);
    } finally {
      for (const uri of owned)
        await FileSystem.deleteAsync(uri, { idempotent: true }).catch(() => {});
    }
  }
  function edit(t?: Transaction, d?: CaptureDraft) {
    setExisting(t);
    setDraft(d);
    setEditor("transaction");
  }
  if (!ledger)
    return (
      <SafeAreaView style={s.safe}>
        <StatusBar style={palette === tokens.dark ? "light" : "dark"} />
        <ScrollView contentContainerStyle={s.gate}>
          <View style={s.gateIntro}>
            <Image
              source={require("../assets/icon.png")}
              style={s.brandBackdrop}
              accessible={false}
            />
            <View style={s.inline}>
              <Image
                source={require("../assets/icon.png")}
                style={s.gateMark}
                accessibilityIgnoresInvertColors
                accessible={false}
              />
              <Text style={s.brand}>SmartExpense.</Text>
            </View>
            <Text style={s.hero}>A clearer view{"\n"}of your money.</Text>
            <Text style={s.subtitle}>
              Track daily spending. Turn receipts and banking screenshots into
              transactions you can review.
            </Text>
            <View style={s.gatePreview}>
              <View style={s.inline}>
                <ScanLine color={palette.accent} size={23} />
                <Text style={s.cardTitle}>Capture. Check. Save.</Text>
              </View>
              <Text style={s.helper}>
                Import an image or PDF, check the amount and keep everything
                together in your ledger.
              </Text>
              <View style={s.previewRule} />
              <View style={s.inline}>
                <ShieldCheck color={palette.accent} size={20} />
                <Text style={[s.body, s.grow]}>
                  Your records stay on this device.
                </Text>
              </View>
            </View>
          </View>
          <View style={s.gateActions}>
            <Action
              title={busy ? "Unlocking..." : "Create or unlock vault"}
              onPress={() => void open()}
              disabled={busy}
              s={s}
            />
            <Action
              title="Explore demo workspace"
              secondary
              onPress={() => {
                setDemo(true);
                demoRef.current = true;
                setLedger(demoLedger());
              }}
              s={s}
            />
            <Text style={[s.helper, { textAlign: "center" }]}>
              Use device biometrics to protect your vault. Demo changes are
              temporary.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  const summary = totals(ledger.transactions, month),
    spent = summary.expense,
    total = ledger.accounts.reduce(
      (n, a) => n + balance(a, ledger.transactions),
      0,
    ),
    rows = ledger.transactions
      .filter(
        (t) =>
          !t.deletedAt &&
          monthOf(t.occurredAt) === month &&
          (tab !== "history" ||
            filter === "all" ||
            (filter === "pending"
              ? t.status === "pending"
              : t.type === filter)) &&
          (tab !== "history" ||
            `${t.title} ${t.note ?? ""}`
              .toLowerCase()
              .includes(search.toLowerCase())) &&
          (tab !== "history" ||
            accountFilter === "all" ||
            t.accountId === accountFilter ||
            t.destinationAccountId === accountFilter) &&
          (tab !== "history" ||
            categoryFilter === "all" ||
            t.categoryId === categoryFilter),
      )
      .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  const cats = ledger.categories.map((c) => ({
    ...c,
    spent: categorySpend(ledger.transactions, c.id, month),
    budget: ledger.budgets.find(
      (b) => b.categoryId === c.id && b.month === month,
    ),
  }));
  const txRow = (t: Transaction) => (
    <Pressable
      key={t.id}
      accessibilityRole="button"
      accessibilityLabel={`Edit ${t.title}, ${m(t.amountMinor)}`}
      onPress={() => edit(t)}
      style={({ pressed }) => [s.transaction, pressed && s.pressed]}
    >
      <View style={s.txIcon}>
        {t.type === "income" ? (
          <ArrowDownLeft size={20} color={palette.accent} />
        ) : t.type === "transfer" ? (
          <ArrowLeftRight size={20} color={palette.accent} />
        ) : (
          <ArrowUpRight size={20} color={palette.accent} />
        )}
      </View>
      <View style={s.grow}>
        <Text style={s.rowTitle}>{t.title}</Text>
        <Text style={s.meta}>
          {ledger.categories.find((c) => c.id === t.categoryId)?.name ??
            "Transfer"}{" "}
          ·{" "}
          {t.status === "pending"
            ? "Review needed"
            : ledger.accounts.find((a) => a.id === t.accountId)?.name}
        </Text>
      </View>
      <View>
        <Text
          style={[s.rowTitle, t.type === "income" && { color: palette.accent }]}
        >
          {t.type === "income" ? "+" : t.type === "expense" ? "−" : ""}
          {m(t.amountMinor)}
        </Text>
        <Text style={[s.meta, { textAlign: "right" }]}>
          {new Intl.DateTimeFormat(ledger.settings.locale, {
            month: "short",
            day: "numeric",
          }).format(new Date(t.occurredAt))}
        </Text>
      </View>
    </Pressable>
  );
  return (
    <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>
      <StatusBar style={ledger.settings.theme === "dark" ? "light" : "dark"} />
      <View style={s.header}>
        <View style={s.inline}>
          <Image
            source={require("../assets/icon.png")}
            style={s.headerAppIcon}
            accessible={false}
          />
          <Text style={s.brand}>SmartExpense.</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Settings"
          onPress={() => setTab("settings")}
          style={s.iconButton}
        >
          <Settings color={palette.text} size={22} />
        </Pressable>
      </View>
      {busy && tab !== "scan" && (
        <Text accessibilityLiveRegion="polite" style={s.status}>
          Working on your device…
        </Text>
      )}
      {message !== "" && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Dismiss message: ${message}`}
          onPress={() => setMessage("")}
          style={s.status}
        >
          <Text style={s.body}>{message}</Text>
        </Pressable>
      )}
      {tab === "history" ? (
        <View style={s.content}>
          <View style={s.between}>
            <Text style={s.heading}>{tr("transactions")}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Add transaction"
              onPress={() => edit()}
              style={s.addButton}
            >
              <Plus color="#fff" size={23} />
            </Pressable>
          </View>
          <TextInput
            style={s.input}
            accessibilityLabel="Search transactions"
            placeholder={tr("search")}
            placeholderTextColor={palette.muted}
            value={search}
            onChangeText={setSearch}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: historyFilters }}
            onPress={() => setHistoryFilters(!historyFilters)}
            style={s.filterToggle}
          >
            <SlidersHorizontal size={18} color={palette.accent} />
            <Text style={[s.link, s.grow]}>Filters</Text>
            <Text style={s.meta}>
              {accountFilter !== "all" || categoryFilter !== "all"
                ? "Filters active"
                : filter === "all"
                  ? "All types"
                  : filter}
            </Text>
            <ChevronDown size={18} color={palette.muted} />
          </Pressable>
          {historyFilters && (
            <View style={s.filterPanel}>
              <TextInput
                style={s.input}
                accessibilityLabel="Month YYYY-MM"
                value={month}
                onChangeText={(v) => {
                  setMonth(v);
                }}
                placeholder="YYYY-MM"
              />
              <Choice
                options={["all", "expense", "income", "transfer", "pending"]}
                value={filter}
                onChange={setFilter}
                s={s}
              />
              <View style={s.columns}>
                <NativeSelect
                  label="Account"
                  value={accountFilter}
                  onChange={setAccountFilter}
                  options={[
                    { id: "all", name: "All accounts" },
                    ...ledger.accounts,
                  ]}
                  s={s}
                />
                <NativeSelect
                  label="Category"
                  value={categoryFilter}
                  onChange={setCategoryFilter}
                  options={[
                    { id: "all", name: "All categories" },
                    ...ledger.categories,
                  ]}
                  s={s}
                />
              </View>
            </View>
          )}
          <FlatList
            data={rows}
            keyExtractor={(t) => t.id}
            renderItem={({ item }) => txRow(item)}
            contentContainerStyle={{ paddingBottom: 20 }}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={<Text style={s.helper}>{tr("noData")}</Text>}
          />
        </View>
      ) : (
        <ScrollView
          key={tab}
          contentContainerStyle={s.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {tab === "home" && (
            <>
              <Text style={s.eyebrow}>
                {demo
                  ? tr("demo")
                  : new Intl.DateTimeFormat(ledger.settings.locale, {
                      weekday: "long",
                      month: "long",
                      day: "numeric",
                    }).format(new Date())}
              </Text>
              <Text style={s.heading}>Your overview</Text>
              <Text style={s.subtitle}>
                A little clarity for your everyday spending.
              </Text>
              <View style={s.balance}>
                <View style={s.between}>
                  <Text style={s.balanceLabel}>{tr("balance")}</Text>
                  <Wallet color="#d0e8dc" size={22} />
                </View>
                <Text style={s.balanceNumber}>{m(total)}</Text>
                <Text style={s.balanceLabel}>
                  Across {ledger.accounts.length} accounts
                </Text>
              </View>
              <View style={s.columns}>
                <View style={[s.card, s.half]}>
                  <ArrowDownLeft color={palette.accent} size={20} />
                  <Text style={s.meta}>{tr("income")}</Text>
                  <Text style={s.metric}>{m(summary.income)}</Text>
                </View>
                <View style={[s.card, s.half]}>
                  <ArrowUpRight color="#af723f" size={20} />
                  <Text style={s.meta}>{tr("expense")}</Text>
                  <Text style={s.metric}>{m(spent)}</Text>
                </View>
              </View>
              <View style={s.columns}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Add transaction"
                  onPress={() => edit()}
                  style={({ pressed }) => [
                    s.homeAction,
                    s.homeActionPrimary,
                    pressed && s.pressed,
                  ]}
                >
                  <Plus size={22} color="#fff" />
                  <Text style={s.buttonText}>Add transaction</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Open Smart Capture"
                  onPress={() => setTab("scan")}
                  style={({ pressed }) => [s.homeAction, pressed && s.pressed]}
                >
                  <ScanLine size={22} color={palette.accent} />
                  <Text style={s.rowTitle}>Scan & import</Text>
                </Pressable>
              </View>
              <View style={s.between}>
                <Text style={s.cardTitle}>{tr("recent")}</Text>
                <Pressable
                  onPress={() => setTab("history")}
                  accessibilityRole="button"
                  style={s.iconButton}
                >
                  <Text style={s.link}>View all</Text>
                </Pressable>
              </View>
              {rows.slice(0, 5).map(txRow)}
              {!rows.length && (
                <Text style={s.helper}>
                  Add your first transaction to get started.
                </Text>
              )}
              <View style={s.card}>
                <View style={s.between}>
                  <Text style={s.cardTitle}>{tr("budget")}</Text>
                  <Text style={s.rowTitle}>
                    {Math.round((spent / ledger.settings.monthlyBudget) * 100)}%
                    used
                  </Text>
                </View>
                <View style={s.progress}>
                  <View
                    style={[
                      s.progressFill,
                      {
                        width: `${Math.min(100, (spent / ledger.settings.monthlyBudget) * 100)}%`,
                      },
                    ]}
                  />
                </View>
                <Text style={s.meta}>
                  {m(ledger.settings.monthlyBudget - spent)} {tr("remaining")}
                </Text>
              </View>
            </>
          )}
          {tab === "scan" && (
            <CaptureWorkspace
              palette={palette}
              drafts={drafts}
              busy={busy}
              text={captureText}
              setText={setCaptureText}
              money={m}
              onImage={() => void pickImage()}
              onCamera={() => void pickImage(true)}
              onFiles={() => void pickDocuments()}
              onCancel={() => {
                recognitionEpoch.current++;
                CaptureNative?.cancelRecognition();
                setMessage("Recognition cancelled; completed drafts remain.");
              }}
              onParseText={() => {
                try {
                  setDrafts([...drafts, ...parseText(captureText)]);
                  setCaptureText("");
                } catch (e) {
                  showError(e);
                }
              }}
              onParseDocument={() => {
                try {
                  setDrafts([...drafts, parseDocument(captureText)]);
                  setCaptureText("");
                } catch (e) {
                  showError(e);
                }
              }}
              onReview={(d) => edit(undefined, d)}
              onDiscard={(i) => setDrafts(drafts.filter((_, j) => j !== i))}
            />
          )}
          {tab === "reports" && (
            <>
              <Text style={s.heading}>{tr("reports")}</Text>
              <Field
                label="Month (YYYY-MM)"
                value={month}
                onChange={setMonth}
                s={s}
              />
              <View style={s.card}>
                <Text style={s.cardTitle}>Your spending plan</Text>
                <Text style={s.bigNumber}>{m(spent)}</Text>
                <Text style={s.meta}>
                  of {m(ledger.settings.monthlyBudget)} this month
                </Text>
                <Action
                  title="Set budget"
                  secondary
                  onPress={() => setEditor("budget")}
                  s={s}
                />
              </View>
              {cats
                .filter((c) => c.spent || c.budget)
                .map((c) => (
                  <View key={c.id} style={s.card}>
                    <View style={s.between}>
                      <Text style={s.rowTitle}>{c.name}</Text>
                      <Text style={s.rowTitle}>{m(c.spent)}</Text>
                    </View>
                    <View style={s.progress}>
                      <View
                        style={[
                          s.progressFill,
                          {
                            width: `${Math.min(100, (c.spent / (c.budget?.limitMinor ?? spent ?? 1)) * 100)}%`,
                            backgroundColor: c.color,
                          },
                        ]}
                      />
                    </View>
                    <Text style={s.meta}>
                      {c.budget
                        ? `${m(c.budget.limitMinor - c.spent)} remaining`
                        : `${Math.round((c.spent / (spent || 1)) * 100)}% of spending`}
                    </Text>
                  </View>
                ))}
              <Text style={s.cardTitle}>Year at a glance</Text>
              <View style={s.card}>
                {Array.from({ length: 12 }, (_, i) => {
                  const mo = `${month.slice(0, 4)}-${String(i + 1).padStart(2, "0")}`,
                    t = totals(ledger.transactions, mo);
                  return (
                    <View key={mo} style={s.yearRow}>
                      <Text style={s.meta}>{mo}</Text>
                      <Text style={s.meta}>
                        In {m(t.income)} / Out {m(t.expense)}
                      </Text>
                    </View>
                  );
                })}
              </View>
              <View style={s.between}>
                <Text style={s.cardTitle}>Recurring & subscriptions</Text>
                <Pressable
                  style={s.iconButton}
                  accessibilityLabel="Add recurring schedule"
                  onPress={() => setEditor("recurring")}
                >
                  <Plus color={palette.accent} size={24} />
                </Pressable>
              </View>
              {ledger.recurring.map((r) => (
                <View style={s.card} key={r.id}>
                  <Text style={s.rowTitle}>{r.title}</Text>
                  <Text style={s.meta}>
                    {m(r.amountMinor)} · {r.frequency} · next {r.nextDate}
                  </Text>
                  <Action
                    title={r.active ? "Pause" : "Resume"}
                    secondary
                    onPress={() =>
                      void commit({
                        ...ledger,
                        recurring: ledger.recurring.map((x) =>
                          x.id === r.id ? { ...x, active: !x.active } : x,
                        ),
                      }).catch(showError)
                    }
                    s={s}
                  />
                  <Action
                    title="Delete schedule"
                    secondary
                    onPress={() =>
                      Alert.alert("Delete schedule?", r.title, [
                        { text: "Cancel" },
                        {
                          text: "Delete",
                          style: "destructive",
                          onPress: () =>
                            void commit({
                              ...ledger,
                              recurring: ledger.recurring.filter(
                                (x) => x.id !== r.id,
                              ),
                            }).catch(showError),
                        },
                      ])
                    }
                    s={s}
                  />
                </View>
              ))}
              <Action
                title="Add recurring"
                onPress={() => setEditor("recurring")}
                s={s}
              />
            </>
          )}
          {tab === "wallets" && (
            <>
              <Text style={s.heading}>{tr("accounts")}</Text>
              {ledger.accounts.map((a) => (
                <View key={a.id} style={s.card}>
                  <View style={s.between}>
                    <Wallet size={26} color={a.color} />
                    <Text style={s.meta}>{a.kind}</Text>
                  </View>
                  <Text style={s.cardTitle}>{a.name}</Text>
                  <Text style={s.bigNumber}>
                    {m(balance(a, ledger.transactions))}
                  </Text>
                  <Text style={s.meta}>Opening {m(a.openingMinor)}</Text>
                  <Action
                    title="Edit account"
                    secondary
                    onPress={() => {
                      setAccountToEdit(a);
                      setEditor("account");
                    }}
                    s={s}
                  />
                  <Action
                    title="Delete empty account"
                    secondary
                    onPress={() => {
                      if (
                        ledger.accounts.length === 1 ||
                        ledger.transactions.some(
                          (t) =>
                            t.accountId === a.id ||
                            t.destinationAccountId === a.id,
                        ) ||
                        ledger.recurring.some((r) => r.accountId === a.id)
                      ) {
                        Alert.alert(
                          "Account in use",
                          "Keep at least one account. Accounts with records cannot be deleted.",
                        );
                        return;
                      }
                      Alert.alert("Delete account?", a.name, [
                        { text: "Cancel" },
                        {
                          text: "Delete",
                          style: "destructive",
                          onPress: () =>
                            void commit({
                              ...ledger,
                              accounts: ledger.accounts.filter(
                                (x) => x.id !== a.id,
                              ),
                            }).catch(showError),
                        },
                      ]);
                    }}
                    s={s}
                  />
                </View>
              ))}
              <Action
                title="Add account"
                onPress={() => {
                  setAccountToEdit(undefined);
                  setEditor("account");
                }}
                s={s}
              />
              <Action
                title="Transfer between accounts"
                secondary
                onPress={() =>
                  edit(undefined, {
                    title: "Account transfer",
                    type: "transfer",
                    warnings: [],
                  })
                }
                s={s}
              />
            </>
          )}
          {tab === "settings" && (
            <>
              <Text style={s.heading}>{tr("settings")}</Text>
              <View style={s.card}>
                <Text style={s.cardTitle}>Your workspace</Text>
                <Choice
                  options={["light", "dark"]}
                  value={ledger.settings.theme}
                  onChange={(v) =>
                    void commit({
                      ...ledger,
                      settings: {
                        ...ledger.settings,
                        theme: v as "light" | "dark",
                      },
                    }).catch(showError)
                  }
                  s={s}
                />
                <Choice
                  options={["en", "vi"]}
                  value={ledger.settings.locale}
                  onChange={(v) =>
                    void commit({
                      ...ledger,
                      settings: {
                        ...ledger.settings,
                        locale: v as "en" | "vi",
                      },
                    }).catch(showError)
                  }
                  s={s}
                />
                <Text style={s.helper}>
                  Core navigation is translated. Advanced setup guidance is in
                  English. Currency: VND.
                </Text>
                <Action
                  title="Lock vault"
                  secondary
                  onPress={() => void lock()}
                  s={s}
                />
              </View>
              <View style={s.card}>
                <Text style={s.cardTitle}>Backups & privacy</Text>
                <Text style={s.helper}>
                  This device has its own vault. There is no cloud sync. Backups
                  use a separate passphrase and work across web and mobile.
                </Text>
                <Action
                  title="Export encrypted backup"
                  onPress={() => setEditor("backup")}
                  s={s}
                />
                <Action
                  title="Restore encrypted backup"
                  secondary
                  onPress={() => setEditor("restore")}
                  s={s}
                />
                {demo && (
                  <Action
                    title="Create a real vault"
                    secondary
                    onPress={() => void open()}
                    s={s}
                  />
                )}
              </View>
              <View style={s.card}>
                <CsvPanel ledger={ledger} onSave={commit} />
              </View>
              <View style={s.card}>
                <Text style={s.cardTitle}>Categories & rules</Text>
                <Text style={s.helper}>
                  {ledger.categories.map((c) => c.name).join(" · ")}
                </Text>
                <Action
                  title="Add category"
                  secondary
                  onPress={() => setEditor("category")}
                  s={s}
                />
                <Action
                  title="Add merchant rule"
                  secondary
                  onPress={() => setEditor("rule")}
                  s={s}
                />
                {ledger.rules.map((r) => (
                  <Text key={r.id} style={s.meta}>
                    {r.keyword} →{" "}
                    {ledger.categories.find((c) => c.id === r.categoryId)?.name}
                  </Text>
                ))}
              </View>
              <View style={s.card}>
                <Text style={s.cardTitle}>Android notification capture</Text>
                <Text style={s.helper}>
                  {CaptureNative?.notificationCaptureAvailable()
                    ? "Opt-in capture reads approved banking apps. Review every queued draft."
                    : "Automatic bank notification reading is unavailable in this preview. Import an image or PDF from Scan, or enter a transaction manually."}
                </Text>
                {CaptureNative?.notificationCaptureAvailable() && (
                  <Action
                    title="Enable capture & open permission settings"
                    secondary
                    onPress={() => {
                      if (!CaptureNative) {
                        Alert.alert(
                          "Android only",
                          "Use an Android development build.",
                        );
                        return;
                      }
                      CaptureNative.setNotificationCapture(true);
                      CaptureNative.requestNotificationAccess();
                    }}
                    s={s}
                  />
                )}
                <Action
                  title="Disable notification capture"
                  secondary
                  onPress={() => {
                    CaptureNative?.setNotificationCapture(false);
                    setMessage("Capture disabled.");
                  }}
                  s={s}
                />
                <Action
                  title="Review queued notifications"
                  secondary
                  onPress={async () => {
                    try {
                      if (!CaptureNative)
                        throw Error("Android development build required");
                      const pending =
                        await CaptureNative.pendingNotifications();
                      setDrafts([
                        ...drafts,
                        ...pending.map((n) => ({
                          ...n,
                          source: "notification" as const,
                          warnings: [
                            "Check notification time and amount against your bank.",
                          ],
                        })),
                      ]);
                      setTab("scan");
                      setMessage(
                        `${pending.length} queued drafts. Clear the queue after saving.`,
                      );
                    } catch (e) {
                      showError(e);
                    }
                  }}
                  s={s}
                />
                <Action
                  title="Clear notification queue"
                  secondary
                  onPress={() =>
                    Alert.alert(
                      "Clear queue?",
                      "Unsaved notification candidates will be removed.",
                      [
                        { text: "Cancel" },
                        {
                          text: "Clear",
                          style: "destructive",
                          onPress: () =>
                            void CaptureNative?.clearNotifications(),
                        },
                      ],
                    )
                  }
                  s={s}
                />
              </View>
              <View style={s.card}>
                <Text style={s.cardTitle}>Daily reminder</Text>
                <Text style={s.helper}>
                  Add the SmartExpense widget from your launcher. Amounts are
                  hidden by default. Enabling the summary makes this month’s
                  expenses visible on your home screen; it refreshes when you
                  use the app.
                </Text>
                <Action
                  title={
                    ledger.settings.widgetEnabled
                      ? "Hide widget amounts"
                      : "Show expenses on home widget"
                  }
                  secondary
                  onPress={() =>
                    void commit({
                      ...ledger,
                      settings: {
                        ...ledger.settings,
                        widgetEnabled: !ledger.settings.widgetEnabled,
                      },
                    }).catch(showError)
                  }
                  s={s}
                />
                <Action
                  title="Remind me at 8 PM"
                  secondary
                  onPress={async () => {
                    try {
                      await Notifications.setNotificationChannelAsync(
                        "reminders",
                        {
                          name: "Spending reminders",
                          importance: Notifications.AndroidImportance.DEFAULT,
                        },
                      );
                      const p = await Notifications.requestPermissionsAsync();
                      if (!p.granted)
                        throw Error(
                          "Notification permission is needed for reminders",
                        );
                      await Notifications.cancelAllScheduledNotificationsAsync();
                      await Notifications.scheduleNotificationAsync({
                        content: {
                          title: "A little check-in",
                          body: "Record today’s spending when you have a moment.",
                        },
                        trigger: {
                          type: Notifications.SchedulableTriggerInputTypes
                            .DAILY,
                          hour: 20,
                          minute: 0,
                          channelId: "reminders",
                        },
                      });
                      setMessage("Daily reminder set for 8 PM.");
                    } catch (e) {
                      showError(e);
                    }
                  }}
                  s={s}
                />
                <Action
                  title="Turn reminder off"
                  secondary
                  onPress={() =>
                    void Notifications.cancelAllScheduledNotificationsAsync()
                      .then(() => setMessage("Reminder disabled."))
                      .catch(showError)
                  }
                  s={s}
                />
              </View>
            </>
          )}
          <Text style={[s.helper, { textAlign: "center", marginVertical: 16 }]}>
            {demo ? "Demo changes are not saved." : "Encrypted on this device"}
          </Text>
        </ScrollView>
      )}
      <View style={[s.tabs, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        {(
          [
            ["home", LayoutDashboard, "Home"],
            ["history", ArrowLeftRight, "History"],
            ["scan", ScanLine, "Scan"],
            ["reports", ChartNoAxesCombined, "Reports"],
            ["wallets", Wallet, "Wallets"],
          ] as const
        ).map(([key, Icon, label]) => (
          <Pressable
            accessibilityRole="tab"
            accessibilityState={{ selected: tab === key }}
            accessibilityLabel={label}
            key={key}
            onPress={() => setTab(key)}
            style={({ pressed }) => [
              s.tab,
              tab === key && key !== "scan" && s.activeTab,
              pressed && s.pressed,
            ]}
          >
            <View style={key === "scan" ? s.scanTab : undefined}>
              <Icon
                size={22}
                color={
                  key === "scan"
                    ? "#fff"
                    : tab === key
                      ? palette.accent
                      : palette.muted
                }
              />
            </View>
            <Text
              style={[
                s.tabLabel,
                tab === key && { color: palette.accent, fontWeight: "700" },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        ))}
      </View>
      <Modal
        visible={editor !== null}
        animationType={reduceMotion ? "none" : "slide"}
        onRequestClose={() => setEditor(null)}
      >
        <SafeAreaView style={s.safe}>
          <View style={s.header}>
            <Text accessibilityRole="header" style={[s.cardTitle, s.grow]}>
              {editor === "transaction"
                ? existing
                  ? "Edit transaction"
                  : draft
                    ? "Review draft"
                    : "New transaction"
                : editor === "backup"
                  ? "Encrypted backup"
                  : editor === "restore"
                    ? "Restore backup"
                    : `Add ${editor}`}
            </Text>
            <Pressable
              accessibilityLabel="Close form"
              style={s.iconButton}
              onPress={() => setEditor(null)}
            >
              <X color={palette.text} size={24} />
            </Pressable>
          </View>
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView
              contentContainerStyle={s.scroll}
              keyboardShouldPersistTaps="handled"
            >
              <EditorForm
                key={`${editor}-${existing?.id ?? ""}-${draft?.title ?? ""}`}
                kind={editor}
                ledger={ledger}
                existing={existing}
                accountToEdit={accountToEdit}
                draft={draft}
                month={month}
                s={s}
                onSave={async (next) => {
                  await commit(next);
                  if (draft)
                    setDrafts((prev) => prev.filter((d) => d !== draft));
                  setEditor(null);
                  void Haptics.notificationAsync(
                    Haptics.NotificationFeedbackType.Success,
                  ).catch(() => {});
                }}
                onDone={() => setEditor(null)}
              />
              {editor === "transaction" && existing && (
                <Action
                  title="Delete transaction"
                  secondary
                  onPress={() =>
                    Alert.alert("Delete transaction?", existing.title, [
                      { text: "Cancel" },
                      {
                        text: "Delete",
                        style: "destructive",
                        onPress: () =>
                          void commit({
                            ...ledger,
                            transactions: ledger.transactions.map((t) =>
                              t.id === existing.id
                                ? {
                                    ...t,
                                    deletedAt: new Date().toISOString(),
                                    version: t.version + 1,
                                  }
                                : t,
                            ),
                          })
                            .then(() => setEditor(null))
                            .catch(showError),
                      },
                    ])
                  }
                  s={s}
                />
              )}
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
type S = ReturnType<typeof styles>;
function NativeSelect({
  label,
  value,
  onChange,
  options,
  s,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: { id: string; name: string }[];
  s: S;
}) {
  const [open, setOpen] = useState(false);
  return (
    <View style={{ flex: 1, minWidth: 0 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${options.find((o) => o.id === value)?.name ?? "All"}`}
        onPress={() => setOpen(true)}
        style={[s.input, { justifyContent: "center" }]}
      >
        <Text style={s.meta}>{label}</Text>
        <View style={s.between}>
          <Text style={[s.rowTitle, s.grow]}>
            {options.find((o) => o.id === value)?.name ?? "All"}
          </Text>
          <ChevronDown size={18} color={s.helper.color} />
        </View>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="none"
        onRequestClose={() => setOpen(false)}
      >
        <View
          style={{
            flex: 1,
            justifyContent: "center",
            padding: 24,
            backgroundColor: "#071a1280",
          }}
        >
          <View style={[s.card, { maxHeight: "80%" }]} accessibilityViewIsModal>
            <Text style={s.cardTitle}>{label}</Text>
            <ScrollView contentContainerStyle={{ gap: 8 }}>
              {options.map((o) => (
                <Action
                  key={o.id}
                  title={`${o.id === value ? "✓ " : ""}${o.name}`}
                  secondary
                  onPress={() => {
                    onChange(o.id);
                    setOpen(false);
                  }}
                  s={s}
                />
              ))}
            </ScrollView>
            <Action title="Cancel" onPress={() => setOpen(false)} s={s} />
          </View>
        </View>
      </Modal>
    </View>
  );
}
function Action({
  title,
  onPress,
  s,
  secondary = false,
  disabled = false,
}: {
  title: string;
  onPress: () => void;
  s: S;
  secondary?: boolean;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        secondary && s.secondary,
        pressed && s.pressed,
        disabled && { opacity: 0.5 },
      ]}
    >
      <Text style={[s.buttonText, secondary && s.secondaryText]}>{title}</Text>
    </Pressable>
  );
}
function Field({
  label,
  value,
  onChange,
  s,
  number = false,
  secure = false,
  multiline = false,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  s: S;
  number?: boolean;
  secure?: boolean;
  multiline?: boolean;
}) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        style={[s.input, multiline && { minHeight: 90 }]}
        value={value}
        onChangeText={onChange}
        keyboardType={number ? "number-pad" : "default"}
        secureTextEntry={secure}
        multiline={multiline}
        autoCapitalize={secure ? "none" : "sentences"}
      />
    </View>
  );
}
function Choice({
  options,
  value,
  onChange,
  s,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  s: S;
}) {
  return (
    <View style={s.choices}>
      {options.map((v) => (
        <Pressable
          key={v}
          accessibilityRole="radio"
          accessibilityState={{ checked: v === value }}
          onPress={() => onChange(v)}
          style={[s.chip, v === value && s.chipActive]}
        >
          <Text style={[s.chipText, v === value && s.chipActiveText]}>{v}</Text>
        </Pressable>
      ))}
    </View>
  );
}
function EditorForm({
  kind,
  ledger: l,
  existing: t,
  accountToEdit: a,
  draft: d,
  month,
  s,
  onSave,
  onDone,
}: {
  kind: Editor;
  ledger: Ledger;
  existing?: Transaction;
  accountToEdit?: Account;
  draft?: CaptureDraft;
  month: string;
  s: S;
  onSave: (l: Ledger) => Promise<void>;
  onDone: () => void;
}) {
  const initialDocument = t?.document ?? d?.document;
  const [showCaptureDetails, setShowCaptureDetails] = useState(false);
  const [showDocumentDetails, setShowDocumentDetails] = useState(false);
  const [documentKind, setDocumentKind] = useState(
    initialDocument?.kind ?? "unknown",
  );
  const [documentMerchant, setDocumentMerchant] = useState(
    initialDocument?.merchant ?? "",
  );
  const [documentSubtotal, setDocumentSubtotal] = useState(
    String(initialDocument?.subtotalMinor ?? ""),
  );
  const [documentTax, setDocumentTax] = useState(
    String(initialDocument?.taxMinor ?? ""),
  );
  const [documentDiscount, setDocumentDiscount] = useState(
    String(initialDocument?.discountMinor ?? ""),
  );
  const [documentItems, setDocumentItems] = useState(
    encodeItems(initialDocument?.items ?? []),
  );
  const [title, setTitle] = useState(
      kind === "account" ? (a?.name ?? "") : (t?.title ?? d?.title ?? ""),
    ),
    [amount, setAmount] = useState(
      String(
        kind === "account"
          ? (a?.openingMinor ?? "")
          : (t?.amountMinor ?? d?.amountMinor ?? ""),
      ),
    ),
    [type, setType] = useState(t?.type ?? d?.type ?? "expense"),
    [account, setAccount] = useState(t?.accountId ?? l.accounts[0].id),
    [destination, setDestination] = useState(
      t?.destinationAccountId ?? l.accounts[1]?.id ?? "",
    ),
    [category, setCategory] = useState(
      t?.categoryId ?? categorize(d?.title ?? "", l),
    ),
    [date, setDate] = useState(
      t?.occurredAt ?? d?.occurredAt ?? new Date().toISOString(),
    ),
    [note, setNote] = useState(t?.note ?? ""),
    [provider, setProvider] = useState(t?.provider ?? d?.provider ?? ""),
    [reference, setReference] = useState(t?.reference ?? d?.reference ?? ""),
    [frequency, setFrequency] = useState("monthly"),
    [accountType, setAccountType] = useState(a?.kind ?? "bank"),
    [duplicateConfirmed, setDuplicateConfirmed] = useState(false),
    [password, setPassword] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  async function share(content: string, name: string) {
    if (!(await Sharing.isAvailableAsync()))
      throw Error("File sharing is unavailable");
    const path = FileSystem.cacheDirectory + name;
    try {
      await FileSystem.writeAsStringAsync(path, content);
      await Sharing.shareAsync(path, { mimeType: "application/json" });
    } finally {
      await FileSystem.deleteAsync(path, { idempotent: true });
    }
  }
  async function submit() {
    setBusy(true);
    setError("");
    try {
      if (kind === "backup") {
        await share(
          JSON.stringify(await seal(l, password, Crypto.getRandomBytes)),
          "smart-expense-backup.json",
        );
        onDone();
        return;
      }
      if (kind === "restore") {
        const result = await DocumentPicker.getDocumentAsync({
          type: "application/json",
          copyToCacheDirectory: true,
        });
        if (result.canceled) return;
        const file = result.assets[0];
        if ((file.size ?? 0) > 50000000) throw Error("Backup is too large");
        try {
          const value = LedgerSchema.parse(
            await unseal(
              JSON.parse(await FileSystem.readAsStringAsync(file.uri)),
              password,
            ),
          );
          Alert.alert(
            "Replace all records?",
            "Make a backup of your current vault first.",
            [
              { text: "Cancel" },
              {
                text: "Replace",
                style: "destructive",
                onPress: () =>
                  void onSave(value).catch((e) => setError(String(e))),
              },
            ],
          );
        } finally {
          await FileSystem.deleteAsync(file.uri, { idempotent: true });
        }
        return;
      }
      let next = l;
      if (kind === "transaction") {
        const now = new Date().toISOString();
        const value: Transaction = {
          id: t?.id ?? id(),
          document: initialDocument
            ? {
                ...initialDocument,
                kind: documentKind,
                merchant: documentMerchant,
                invoiceNumber: reference || undefined,
                subtotalMinor:
                  documentSubtotal !== ""
                    ? Number(documentSubtotal)
                    : undefined,
                taxMinor: documentTax !== "" ? Number(documentTax) : undefined,
                discountMinor:
                  documentDiscount !== ""
                    ? Number(documentDiscount)
                    : undefined,
                items: decodeItems(documentItems),
              }
            : undefined,
          title,
          type,
          amountMinor: Number(amount),
          currency: "VND",
          accountId: account,
          destinationAccountId: type === "transfer" ? destination : undefined,
          categoryId: type === "transfer" ? undefined : category,
          occurredAt: new Date(date).toISOString(),
          note,
          source:
            t?.source ??
            d?.source ??
            (d?.provider ? "screenshot" : d ? "text" : "manual"),
          provider: provider || undefined,
          reference: reference || undefined,
          status: "confirmed",
          createdAt: t?.createdAt ?? now,
          updatedAt: now,
          version: t?.version ?? 1,
        };
        const dupe = duplicate(
          value,
          l.transactions.filter((x) => x.id !== value.id),
        );
        if (dupe && !duplicateConfirmed)
          throw Error(
            `Possible duplicate: ${dupe.title}. Review the existing record.`,
          );
        next = upsert(l, value);
      }
      if (kind === "account") {
        const accountValue = AccountSchema.parse({
          id: a?.id ?? id(),
          name: title,
          kind: accountType,
          openingMinor: Number(amount || 0),
          color: "#185B46",
        });
        next = {
          ...l,
          accounts: [
            ...l.accounts.filter((x) => x.id !== accountValue.id),
            accountValue,
          ],
        };
      }
      if (kind === "category") {
        const c = CategorySchema.parse({
          id: id(),
          name: title,
          color: "#5277AC",
          icon: "CircleDot",
        });
        next = { ...l, categories: [...l.categories, c] };
      }
      if (kind === "rule") {
        if (!title.trim()) throw Error("Enter a keyword");
        next = {
          ...l,
          rules: [
            { id: id(), keyword: title.trim(), categoryId: category },
            ...l.rules,
          ],
        };
      }
      if (kind === "budget") {
        const b = BudgetSchema.parse({
          id: id(),
          categoryId: category,
          month,
          limitMinor: Number(amount),
        });
        next = {
          ...l,
          budgets:
            title === "overall"
              ? l.budgets
              : [
                  ...l.budgets.filter(
                    (x) => !(x.month === month && x.categoryId === category),
                  ),
                  b,
                ],
          settings: {
            ...l.settings,
            monthlyBudget:
              title === "overall" ? b.limitMinor : l.settings.monthlyBudget,
          },
        };
      }
      if (kind === "recurring") {
        const r = RecurringSchema.parse({
          id: id(),
          title,
          type: type === "income" ? "income" : "expense",
          amountMinor: Number(amount),
          accountId: account,
          categoryId: category,
          frequency,
          nextDate: date.slice(0, 10),
          active: true,
        });
        next = { ...l, recurring: [...l.recurring, r] };
      }
      await onSave(next);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Check your details and try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <View style={s.form}>
      {kind === "transaction" && (
        <View style={s.amountPanel}>
          <Text style={s.amountLabel}>Amount in VND</Text>
          <TextInput
            accessibilityLabel="Amount (VND)"
            style={s.amountInput}
            keyboardType="number-pad"
            value={amount}
            onChangeText={setAmount}
            placeholder="0"
            placeholderTextColor={s.amountLabel.color}
            selectTextOnFocus
          />
          <Text style={s.amountHint}>
            {d
              ? "Check this amount against the original."
              : "Enter the total for this transaction."}
          </Text>
        </View>
      )}
      {d && d.warnings.length > 0 && (
        <View style={s.reviewNotice}>
          <Text style={s.label}>Before you save</Text>
          {d.warnings.map((w, i) => (
            <Text key={i} style={s.warning}>
              {w === "Enter the amount before saving" && Number(amount) > 0
                ? "Confirm the amount you entered."
                : w}
            </Text>
          ))}
        </View>
      )}
      {kind === "backup" || kind === "restore" ? (
        <>
          <Text style={s.helper}>
            Use at least 10 characters. This passphrase encrypts backups and is
            separate from device biometrics. There is no recovery.
          </Text>
          <Field
            label="Backup passphrase"
            value={password}
            onChange={setPassword}
            secure
            s={s}
          />
        </>
      ) : (
        <>
          {kind !== "budget" && (
            <Field
              label={
                kind === "account"
                  ? "Account name"
                  : kind === "category"
                    ? "Category name"
                    : kind === "rule"
                      ? "Merchant keyword"
                      : "Title"
              }
              value={title}
              onChange={setTitle}
              s={s}
            />
          )}
          {!["category", "rule", "transaction"].includes(kind ?? "") && (
            <Field
              label={
                kind === "account" ? "Opening balance (VND)" : "Amount (VND)"
              }
              value={amount}
              onChange={setAmount}
              number
              s={s}
            />
          )}
          {kind === "account" && (
            <Choice
              options={["bank", "cash", "wallet"]}
              value={accountType}
              onChange={(v) => setAccountType(v as Account["kind"])}
              s={s}
            />
          )}
          {(kind === "transaction" || kind === "recurring") && (
            <>
              <Text style={s.label}>Type</Text>
              <Choice
                options={
                  kind === "transaction"
                    ? ["expense", "income", "transfer"]
                    : ["expense", "income"]
                }
                value={type}
                onChange={(v) => setType(v as typeof type)}
                s={s}
              />
              <NativeSelect
                label="Account"
                value={account}
                onChange={setAccount}
                options={l.accounts}
                s={s}
              />
              {Platform.OS === "android" && CaptureNative && (
                <View style={s.field}>
                  <Text style={s.label}>
                    {kind === "recurring" ? "Next due date" : "Date & time"}
                  </Text>
                  <Action
                    title={new Intl.DateTimeFormat(l.settings.locale, {
                      dateStyle: "medium",
                      ...(kind === "transaction"
                        ? { timeStyle: "short" as const }
                        : {}),
                    }).format(new Date(date))}
                    secondary
                    onPress={() =>
                      void CaptureNative!
                        .pickDate(date, kind === "transaction")
                        .then(setDate)
                        .catch((e) => setError(String(e)))
                    }
                    s={s}
                  />
                </View>
              )}
            </>
          )}
          {type === "transfer" && kind === "transaction" ? (
            <>
              <Text style={s.label}>Destination account</Text>
              <Choice
                options={l.accounts
                  .filter((a) => a.id !== account)
                  .map((a) => a.name)}
                value={l.accounts.find((a) => a.id === destination)?.name ?? ""}
                onChange={(v) =>
                  setDestination(l.accounts.find((a) => a.name === v)!.id)
                }
                s={s}
              />
            </>
          ) : (
            ["transaction", "recurring", "rule", "budget"].includes(
              kind ?? "",
            ) && (
              <>
                <NativeSelect
                  label="Category"
                  options={l.categories}
                  value={category}
                  onChange={setCategory}
                  s={s}
                />
              </>
            )
          )}
          {kind === "budget" && (
            <Choice
              options={["category", "overall"]}
              value={title || "category"}
              onChange={setTitle}
              s={s}
            />
          )}
          {(kind === "transaction" || kind === "recurring") &&
            !(Platform.OS === "android" && CaptureNative) && (
              <Field
                label={
                  kind === "recurring"
                    ? "Next due date (YYYY-MM-DD)"
                    : "Date & time (YYYY-MM-DDTHH:mm:ss+07:00)"
                }
                value={date}
                onChange={setDate}
                s={s}
              />
            )}
          {kind === "transaction" && (
            <Field
              label="Note"
              value={note}
              onChange={setNote}
              multiline
              s={s}
            />
          )}
          {kind === "recurring" && (
            <Choice
              options={["weekly", "monthly", "yearly"]}
              value={frequency}
              onChange={setFrequency}
              s={s}
            />
          )}
        </>
      )}
      {kind === "transaction" && (
        <View style={s.card}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showCaptureDetails }}
            onPress={() => setShowCaptureDetails(!showCaptureDetails)}
            style={s.disclosureRow}
          >
            <Text style={[s.cardTitle, s.grow]}>Bank & reference</Text>
            <ChevronDown size={20} color={s.helper.color} />
          </Pressable>
          {showCaptureDetails && (
            <>
              <Field
                label="Bank or provider"
                value={provider}
                onChange={setProvider}
                s={s}
              />
              <Field
                label="Transaction reference"
                value={reference}
                onChange={setReference}
                s={s}
              />
              {d?.recipient && (
                <>
                  <Text style={s.helper}>Recipient: {d.recipient}</Text>
                  <Action
                    title="Use recipient as title"
                    secondary
                    onPress={() => setTitle(d.recipient!)}
                    s={s}
                  />
                </>
              )}
            </>
          )}
        </View>
      )}
      {kind === "transaction" && initialDocument && (
        <View style={s.card}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: showDocumentDetails }}
            onPress={() => setShowDocumentDetails(!showDocumentDetails)}
            style={s.disclosureRow}
          >
            <View style={s.grow}>
              <Text style={s.cardTitle}>Document details</Text>
              <Text style={s.helper}>
                {initialDocument.items.length} items, tax and discount
              </Text>
            </View>
            <ChevronDown size={20} color={s.helper.color} />
          </Pressable>
          {showDocumentDetails && (
            <>
              <Choice
                options={[...documentKinds]}
                value={documentKind}
                onChange={(v) => setDocumentKind(v as typeof documentKind)}
                s={s}
              />
              <Text style={s.label}>Merchant</Text>
              <TextInput
                accessibilityLabel="Merchant"
                style={s.input}
                value={documentMerchant}
                maxLength={120}
                onChangeText={setDocumentMerchant}
              />
              <Text style={s.label}>Subtotal (VND)</Text>
              <TextInput
                accessibilityLabel="Subtotal (VND)"
                keyboardType="numeric"
                style={s.input}
                value={documentSubtotal}
                onChangeText={setDocumentSubtotal}
              />
              <Text style={s.label}>Tax (VND)</Text>
              <TextInput
                accessibilityLabel="Tax (VND)"
                keyboardType="numeric"
                style={s.input}
                value={documentTax}
                onChangeText={setDocumentTax}
              />
              <Text style={s.label}>Discount (VND)</Text>
              <TextInput
                accessibilityLabel="Discount (VND)"
                keyboardType="numeric"
                style={s.input}
                value={documentDiscount}
                onChangeText={setDocumentDiscount}
              />
              <Text style={s.label}>Line items</Text>
              <TextInput
                accessibilityLabel="Line items"
                style={[s.input, { minHeight: 100 }]}
                multiline
                maxLength={24000}
                value={documentItems}
                onChangeText={setDocumentItems}
              />
              <Text style={s.helper}>
                One item per line: name | quantity | unit VND | total VND.
                Included in this transaction, never extra expenses.
              </Text>
            </>
          )}
        </View>
      )}
      {error.startsWith("Possible duplicate") && (
        <Action
          title={
            duplicateConfirmed
              ? "Confirmed: separate transaction"
              : "I checked: this is a separate transaction"
          }
          secondary
          onPress={() => setDuplicateConfirmed(!duplicateConfirmed)}
          s={s}
        />
      )}
      {error !== "" && (
        <Text accessibilityRole="alert" style={s.error}>
          {error}
        </Text>
      )}
      <Action
        title={
          busy
            ? "Working…"
            : kind === "backup"
              ? "Export encrypted backup"
              : kind === "restore"
                ? "Choose backup & restore"
                : "Save"
        }
        onPress={() => void submit()}
        disabled={busy}
        s={s}
      />
    </View>
  );
}
function styles(p: typeof tokens.light) {
  return StyleSheet.create({
    homeAction: {
      flex: 1,
      minWidth: 130,
      minHeight: 88,
      padding: 16,
      borderRadius: 18,
      gap: 9,
      alignItems: "flex-start",
      justifyContent: "center",
      backgroundColor: p.surface,
      borderWidth: 1,
      borderColor: p.border,
    },
    homeActionPrimary: { backgroundColor: "#185B46", borderColor: "#185B46" },
    brandBackdrop: {
      position: "absolute",
      width: 220,
      height: 220,
      right: -45,
      top: 40,
      opacity: 0.07,
      resizeMode: "contain",
    },
    headerAppIcon: {
      width: 29,
      height: 29,
      borderRadius: 8,
      resizeMode: "contain",
    },
    gateIntro: { gap: 24 },
    gateActions: { gap: 12 },
    gateMark: {
      width: 46,
      height: 46,
      borderRadius: 15,
      backgroundColor: "#185B46",
      alignItems: "center",
      justifyContent: "center",
    },
    gatePreview: {
      backgroundColor: p.surface,
      borderRadius: 22,
      padding: 22,
      gap: 16,
      borderWidth: 1,
      borderColor: p.border,
    },
    previewRule: { height: 1, backgroundColor: p.border },
    addButton: {
      width: 48,
      height: 48,
      borderRadius: 16,
      backgroundColor: "#185B46",
      alignItems: "center",
      justifyContent: "center",
    },
    filterToggle: {
      minHeight: 48,
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
    },
    filterPanel: {
      gap: 12,
      backgroundColor: p.surface,
      padding: 14,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: p.border,
    },
    activeTab: { backgroundColor: p.bg, borderRadius: 15 },
    amountPanel: {
      backgroundColor: "#185B46",
      borderRadius: 22,
      padding: 22,
      gap: 10,
    },
    amountLabel: { color: "#d0e8dc", fontSize: 13, fontWeight: "600" },
    amountInput: {
      fontSize: 36,
      lineHeight: 44,
      fontWeight: "700",
      color: "#fff",
      paddingVertical: 4,
      fontVariant: ["tabular-nums"],
      letterSpacing: -1,
    },
    amountHint: { fontSize: 12, lineHeight: 19, color: "#d0e8dc" },
    reviewNotice: {
      padding: 16,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: p.border,
      backgroundColor: p.surface,
      gap: 10,
    },
    disclosureRow: {
      minHeight: 48,
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
    },
    safe: { flex: 1, backgroundColor: p.bg },
    header: {
      paddingHorizontal: 20,
      paddingVertical: 8,
      backgroundColor: p.bg,
      borderBottomWidth: 1,
      borderBottomColor: p.border,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    brand: {
      fontSize: 20,
      fontWeight: "800",
      letterSpacing: -0.7,
      color: p.text,
    },
    inline: { flexDirection: "row", alignItems: "center", gap: 9 },
    scroll: { padding: 20, paddingBottom: 28, gap: 20 },
    content: { flex: 1, padding: 20, gap: 15 },
    gate: {
      flexGrow: 1,
      justifyContent: "space-between",
      padding: 24,
      paddingTop: 32,
      gap: 40,
    },
    logo: {
      backgroundColor: "#185B46",
      width: 72,
      height: 72,
      borderRadius: 23,
      justifyContent: "center",
      alignItems: "center",
      marginBottom: 12,
    },
    hero: {
      fontSize: 40,
      lineHeight: 45,
      fontWeight: "700",
      letterSpacing: -2,
      color: p.text,
    },
    heading: {
      fontSize: 30,
      lineHeight: 37,
      fontWeight: "700",
      letterSpacing: -1,
      color: p.text,
    },
    eyebrow: { fontSize: 12, color: p.muted },
    subtitle: { fontSize: 15, lineHeight: 24, color: p.muted },
    body: { fontSize: 15, color: p.text, lineHeight: 23 },
    helper: { fontSize: 13, lineHeight: 21, color: p.muted },
    trust: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginVertical: 5,
    },
    button: {
      minHeight: 50,
      backgroundColor: "#185B46",
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      padding: 14,
      width: "100%",
    },
    buttonText: { fontSize: 15, fontWeight: "700", color: "#fff" },
    secondary: {
      backgroundColor: p.surface,
      borderWidth: 1,
      borderColor: p.border,
    },
    secondaryText: { color: p.text },
    pressed: { opacity: 0.7 },
    card: {
      backgroundColor: p.surface,
      borderColor: p.border,
      borderWidth: 1,
      borderRadius: 20,
      padding: 18,
      gap: 14,
    },
    captureShortcut: {
      flexDirection: "row",
      alignItems: "center",
      gap: 14,
      minHeight: 80,
      padding: 18,
      borderRadius: 12,
      backgroundColor: p.surface,
      borderWidth: 1,
      borderColor: p.border,
    },
    cardTitle: {
      fontSize: 18,
      fontWeight: "700",
      color: p.text,
      letterSpacing: -0.4,
    },
    balance: {
      backgroundColor: "#185B46",
      borderRadius: 22,
      padding: 24,
      gap: 14,
    },
    balanceLabel: { color: "#d0e8dc", fontSize: 13 },
    balanceNumber: {
      fontSize: 34,
      fontWeight: "600",
      color: "#fff",
      letterSpacing: -1.5,
      fontVariant: ["tabular-nums"],
    },
    columns: { flexDirection: "row", flexWrap: "wrap", gap: 12 },
    half: { flex: 1, minWidth: 130, padding: 16 },
    metric: {
      fontSize: 20,
      fontWeight: "700",
      color: p.text,
      letterSpacing: -0.6,
      fontVariant: ["tabular-nums"],
    },
    bigNumber: {
      fontSize: 30,
      color: p.text,
      fontWeight: "700",
      letterSpacing: -1,
    },
    meta: { fontSize: 12, lineHeight: 19, color: p.muted },
    between: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      gap: 10,
    },
    progress: {
      height: 7,
      backgroundColor: p.bg,
      borderRadius: 5,
      overflow: "hidden",
    },
    progressFill: { height: 7, backgroundColor: p.accent, borderRadius: 5 },
    transaction: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      paddingVertical: 17,
      borderBottomWidth: 1,
      borderBottomColor: p.border,
    },
    txIcon: {
      width: 39,
      height: 39,
      borderRadius: 12,
      backgroundColor: p.surface,
      alignItems: "center",
      justifyContent: "center",
    },
    grow: { flex: 1, minWidth: 0 },
    rowTitle: {
      fontSize: 14,
      fontWeight: "700",
      color: p.text,
      lineHeight: 21,
      fontVariant: ["tabular-nums"],
    },
    link: { fontSize: 13, color: p.accent, fontWeight: "700" },
    iconButton: {
      minWidth: 48,
      minHeight: 48,
      justifyContent: "center",
      alignItems: "center",
    },
    tabs: {
      flexDirection: "row",
      justifyContent: "space-around",
      backgroundColor: p.surface,
      borderTopWidth: 1,
      borderTopColor: p.border,
      paddingTop: 8,
      paddingHorizontal: 10,
      gap: 3,
    },
    tab: {
      flex: 1,
      minHeight: 58,
      alignItems: "center",
      justifyContent: "center",
      gap: 5,
    },
    tabLabel: { fontSize: 11, lineHeight: 16, color: p.muted },
    scanTab: {
      backgroundColor: "#185B46",
      borderRadius: 14,
      paddingHorizontal: 14,
      paddingVertical: 6,
      marginTop: -9,
    },
    field: { gap: 8 },
    label: { fontSize: 14, fontWeight: "600", color: p.text },
    input: {
      backgroundColor: p.surface,
      borderColor: p.border,
      borderWidth: 1,
      borderRadius: 10,
      padding: 14,
      minHeight: 50,
      fontSize: 16,
      color: p.text,
    },
    choices: { flexDirection: "row", flexWrap: "wrap", gap: 9 },
    chip: {
      borderWidth: 1,
      borderColor: p.border,
      borderRadius: 8,
      padding: 12,
      minHeight: 48,
      justifyContent: "center",
      backgroundColor: p.surface,
    },
    chipActive: { backgroundColor: "#185B46", borderColor: "#185B46" },
    chipText: { color: p.text, fontSize: 13 },
    chipActiveText: { color: "#fff" },
    form: { gap: 20 },
    error: {
      fontSize: 13,
      color: p.bg === tokens.dark.bg ? "#ffaba5" : "#ac3d36",
      lineHeight: 21,
    },
    warning: {
      fontSize: 13,
      color: p.muted,
      lineHeight: 21,
      borderLeftWidth: 3,
      borderLeftColor: "#b98441",
      paddingLeft: 12,
    },
    status: { backgroundColor: p.surface, padding: 12, color: p.text },
    yearRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      gap: 12,
      paddingVertical: 5,
    },
  });
}

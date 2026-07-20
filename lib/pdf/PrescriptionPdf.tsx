import { Document, Page, View, Text, StyleSheet, Image, Link } from "@react-pdf/renderer";
import type { Prescription } from "@/lib/types";

const teal = "#0d9488";
const tealDark = "#0f766e";
const slate800 = "#1e293b";
const slate600 = "#475569";
const slate400 = "#94a3b8";
const slate200 = "#e2e8f0";
const slate50 = "#f8fafc";
const tealTint = "#f0fdfa";

const styles = StyleSheet.create({
  page: {
    fontFamily: "Helvetica",
    fontSize: 10,
    color: slate800,
  },
  topBar: {
    height: 8,
    backgroundColor: teal,
  },
  content: {
    padding: 36,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    borderBottomWidth: 1,
    borderBottomColor: slate200,
    paddingBottom: 16,
  },
  logoText: {
    fontFamily: "Helvetica-Bold",
    fontSize: 18,
    color: tealDark,
  },
  logoSubtext: {
    fontSize: 8,
    color: slate400,
    marginTop: 4,
    letterSpacing: 0.5,
  },
  doctorName: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    textAlign: "right",
  },
  doctorSpecialty: {
    fontSize: 9,
    color: teal,
    fontFamily: "Helvetica-Bold",
    textAlign: "right",
    marginTop: 2,
  },
  patientBox: {
    flexDirection: "row",
    justifyContent: "space-between",
    backgroundColor: slate50,
    borderRadius: 8,
    padding: 14,
    marginTop: 20,
  },
  label: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: slate400,
    textTransform: "uppercase",
    letterSpacing: 0.8,
  },
  value: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
    marginTop: 3,
  },
  valueMuted: {
    fontSize: 8,
    color: slate400,
    marginTop: 1,
  },
  diagnosisBox: {
    borderLeftWidth: 3,
    borderLeftColor: teal,
    backgroundColor: tealTint,
    borderTopRightRadius: 6,
    borderBottomRightRadius: 6,
    padding: 12,
    marginTop: 20,
  },
  sectionSpacing: {
    marginTop: 20,
  },
  bulletRow: {
    flexDirection: "row",
    marginTop: 4,
  },
  bulletDot: {
    color: teal,
    marginRight: 6,
    fontSize: 10,
  },
  bulletText: {
    fontSize: 9.5,
    color: slate600,
    flex: 1,
  },
  plainText: {
    fontSize: 9.5,
    color: slate600,
    marginTop: 4,
  },
  rxHeading: {
    flexDirection: "row",
    alignItems: "baseline",
    marginBottom: 8,
  },
  rxSymbol: {
    fontFamily: "Times-BoldItalic",
    fontSize: 15,
    color: tealDark,
    marginRight: 6,
  },
  table: {
    borderWidth: 1,
    borderColor: slate200,
    borderRadius: 8,
    overflow: "hidden",
  },
  tableHeaderRow: {
    flexDirection: "row",
    backgroundColor: slate50,
  },
  tableRow: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: slate200,
  },
  tableRowAlt: {
    backgroundColor: "#fbfcfd",
  },
  th: {
    fontSize: 7,
    fontFamily: "Helvetica-Bold",
    color: slate400,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  td: {
    fontSize: 9.5,
    color: slate600,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  tdName: {
    fontFamily: "Helvetica-Bold",
    color: slate800,
  },
  brandText: {
    fontSize: 7.5,
    fontFamily: "Helvetica",
    color: tealDark,
    marginTop: 2,
  },
  brandManufacturer: {
    color: slate400,
  },
  colMedicine: { width: "34%" },
  colOther: { width: "22%" },
  adviceText: {
    fontSize: 9.5,
    color: slate600,
    marginTop: 5,
    lineHeight: 1.5,
  },
  signatureRow: {
    marginTop: 50,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
  },
  qrBox: {
    alignItems: "center",
  },
  qrImage: {
    width: 62,
    height: 62,
    padding: 4,
    borderWidth: 1,
    borderColor: slate200,
    borderRadius: 4,
  },
  qrCaption: {
    fontSize: 6,
    color: slate400,
    marginTop: 4,
    width: 90,
    textAlign: "center",
  },
  signatureBlock: {
    alignItems: "flex-end",
  },
  signatureName: {
    fontFamily: "Times-Italic",
    fontSize: 22,
    color: slate800,
  },
  signatureLine: {
    borderTopWidth: 1,
    borderTopColor: "#cbd5e1",
    marginTop: 6,
    paddingTop: 6,
    minWidth: 180,
    alignItems: "flex-end",
  },
  signatureDoctor: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    color: slate600,
  },
  signatureMeta: {
    fontSize: 7,
    color: slate400,
    marginTop: 2,
  },
  footer: {
    marginTop: 28,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: "#f1f5f9",
    fontSize: 7,
    color: slate400,
    textAlign: "center",
    lineHeight: 1.5,
  },
});

export function PrescriptionPdf({
  prescription,
  qrDataUrl,
  qrUrl,
}: {
  prescription: Prescription;
  qrDataUrl?: string | null;
  qrUrl?: string | null;
}) {
  const date = new Date(prescription.created_at);
  const dateStr = date.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
  const timeStr = date.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });

  return (
    <Document title={`Prescription — ${prescription.patient_name}`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.topBar} />
        <View style={styles.content}>
          <View style={styles.header}>
            <View>
              <Text style={styles.logoText}>RxPulse</Text>
              <Text style={styles.logoSubtext}>AI-ASSISTED · DOCTOR-VERIFIED PRESCRIPTION</Text>
            </View>
            <View>
              <Text style={styles.doctorName}>{prescription.doctor_name}</Text>
              <Text style={styles.doctorSpecialty}>{prescription.doctor_specialty}</Text>
            </View>
          </View>

          <View style={styles.patientBox}>
            <View>
              <Text style={styles.label}>Patient</Text>
              <Text style={styles.value}>{prescription.patient_name}</Text>
            </View>
            <View>
              <Text style={styles.label}>Age / Gender</Text>
              <Text style={styles.value}>
                {prescription.patient_age ?? "—"} / {prescription.patient_gender ?? "—"}
              </Text>
            </View>
            <View>
              <Text style={styles.label}>Date</Text>
              <Text style={styles.value}>{dateStr}</Text>
              <Text style={styles.valueMuted}>{timeStr}</Text>
            </View>
          </View>

          {prescription.symptoms &&
            (prescription.symptoms.presenting_complaint || prescription.symptoms.reported_details.length > 0) && (
              <View style={styles.sectionSpacing}>
                <Text style={styles.label}>Presenting symptoms</Text>
                {prescription.symptoms.presenting_complaint && (
                  <Text style={styles.plainText}>{prescription.symptoms.presenting_complaint}</Text>
                )}
                {prescription.symptoms.reported_details.map((d, i) => (
                  <View key={i} style={styles.bulletRow}>
                    <Text style={styles.bulletDot}>•</Text>
                    <Text style={styles.bulletText}>{d}</Text>
                  </View>
                ))}
              </View>
            )}

          <View style={styles.diagnosisBox}>
            <Text style={styles.label}>Diagnosis</Text>
            <Text style={[styles.value, { marginTop: 4 }]}>{prescription.diagnosis}</Text>
          </View>

          {prescription.tests.length > 0 && (
            <View style={styles.sectionSpacing}>
              <Text style={styles.label}>Tests advised</Text>
              {prescription.tests.map((t, i) => (
                <View key={i} style={styles.bulletRow}>
                  <Text style={styles.bulletDot}>•</Text>
                  <Text style={styles.bulletText}>{t}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={styles.sectionSpacing}>
            <View style={styles.rxHeading}>
              <Text style={styles.rxSymbol}>Rx</Text>
              <Text style={styles.label}>Medicines</Text>
            </View>
            <View style={styles.table}>
              <View style={styles.tableHeaderRow}>
                <Text style={[styles.th, styles.colMedicine]}>Medicine</Text>
                <Text style={[styles.th, styles.colOther]}>Dosage</Text>
                <Text style={[styles.th, styles.colOther]}>Frequency</Text>
                <Text style={[styles.th, styles.colOther]}>Duration</Text>
              </View>
              {prescription.medicines.map((m, i) => (
                <View key={i} style={[styles.tableRow, ...(i % 2 === 1 ? [styles.tableRowAlt] : [])]}>
                  <View style={[styles.td, styles.colMedicine]}>
                    <Text style={styles.tdName}>{m.name}</Text>
                    {m.brand_name && (
                      <Text style={styles.brandText}>
                        Suggested brand: {m.brand_name}
                        {m.brand_manufacturer ? <Text style={styles.brandManufacturer}> ({m.brand_manufacturer})</Text> : null}
                      </Text>
                    )}
                  </View>
                  <Text style={[styles.td, styles.colOther]}>{m.dosage}</Text>
                  <Text style={[styles.td, styles.colOther]}>{m.frequency}</Text>
                  <Text style={[styles.td, styles.colOther]}>{m.duration}</Text>
                </View>
              ))}
            </View>
          </View>

          {prescription.advice && (
            <View style={styles.sectionSpacing}>
              <Text style={styles.label}>Advice</Text>
              <Text style={styles.adviceText}>{prescription.advice}</Text>
            </View>
          )}

          <View style={styles.signatureRow}>
            <View style={styles.qrBox}>
              {qrDataUrl ? (
                <>
                  {qrUrl ? (
                    <Link src={qrUrl}>
                      <Image src={qrDataUrl} style={styles.qrImage} />
                    </Link>
                  ) : (
                    <Image src={qrDataUrl} style={styles.qrImage} />
                  )}
                  <Text style={styles.qrCaption}>Scan or click to verify</Text>
                </>
              ) : prescription.share_token ? (
                <Text style={styles.qrCaption}>
                  No verified phone/email on file — patient QR verification isn&apos;t available.
                </Text>
              ) : null}
            </View>
            <View style={styles.signatureBlock}>
              <Text style={styles.signatureName}>{prescription.esign_name}</Text>
              <View style={styles.signatureLine}>
                <Text style={styles.signatureDoctor}>{prescription.doctor_name}</Text>
                <Text style={styles.signatureMeta}>Electronically signed · {dateStr}</Text>
              </View>
            </View>
          </View>

          <Text style={styles.footer}>
            This prescription was drafted with AI assistance and reviewed, edited, and approved by the
            prescribing doctor before being finalized. RxPulse does not diagnose or prescribe independently.
          </Text>
        </View>
      </Page>
    </Document>
  );
}

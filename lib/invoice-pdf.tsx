/* eslint-disable jsx-a11y/alt-text */
import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { formatMoney } from "./money";

type PdfLine = {
  description: string;
  quantity: string;
  unitAmount: string;
  tax: string;
  total: string;
};

export type InvoicePdfProps = {
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  status: string;
  currency: string;
  notes?: string | null;
  organization: { name: string };
  client: {
    name: string;
    contactName?: string | null;
    contactEmail?: string | null;
    addressLine1?: string | null;
    addressLine2?: string | null;
    city?: string | null;
    region?: string | null;
    postalCode?: string | null;
    country?: string | null;
  };
  lines: PdfLine[];
  subtotal: string;
  tax: string;
  total: string;
  paid: string;
  balance: string;
};

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: "Helvetica", color: "#111" },
  row: { flexDirection: "row" },
  spaceBetween: { flexDirection: "row", justifyContent: "space-between" },
  h1: { fontSize: 20, fontWeight: 700, marginBottom: 4 },
  muted: { color: "#666" },
  section: { marginTop: 20 },
  label: { color: "#666", fontSize: 9, textTransform: "uppercase", marginBottom: 2 },
  th: {
    backgroundColor: "#f5f5f5",
    padding: 6,
    fontSize: 9,
    fontWeight: 700,
    borderBottom: "1px solid #e5e5e5",
  },
  td: { padding: 6, borderBottom: "1px solid #f0f0f0" },
  right: { textAlign: "right" },
  totals: { marginTop: 12, alignSelf: "flex-end", width: 220 },
  totalsRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 2 },
  totalsEmph: {
    fontWeight: 700,
    borderTop: "1px solid #ccc",
    paddingTop: 4,
    marginTop: 4,
  },
});

export function InvoicePdf(props: InvoicePdfProps) {
  const billTo = [
    props.client.name,
    props.client.contactName,
    props.client.addressLine1,
    props.client.addressLine2,
    [props.client.city, props.client.region, props.client.postalCode].filter(Boolean).join(", "),
    props.client.country,
    props.client.contactEmail,
  ].filter(Boolean) as string[];

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <View style={styles.spaceBetween}>
          <View>
            <Text style={styles.h1}>Invoice</Text>
            <Text style={styles.muted}>{props.organization.name}</Text>
          </View>
          <View>
            <Text style={styles.label}>Invoice #</Text>
            <Text>{props.invoiceNumber}</Text>
            <Text style={styles.label}>Issued</Text>
            <Text>{props.issueDate}</Text>
            <Text style={styles.label}>Due</Text>
            <Text>{props.dueDate}</Text>
            <Text style={styles.label}>Status</Text>
            <Text>{props.status}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.label}>Bill to</Text>
          {billTo.map((line, i) => (
            <Text key={i}>{line}</Text>
          ))}
        </View>

        <View style={styles.section}>
          <View style={styles.row}>
            <Text style={[styles.th, { flex: 4 }]}>Description</Text>
            <Text style={[styles.th, styles.right, { flex: 1 }]}>Qty</Text>
            <Text style={[styles.th, styles.right, { flex: 1.2 }]}>Unit</Text>
            <Text style={[styles.th, styles.right, { flex: 1 }]}>Tax</Text>
            <Text style={[styles.th, styles.right, { flex: 1.2 }]}>Total</Text>
          </View>
          {props.lines.map((l, i) => (
            <View style={styles.row} key={i}>
              <Text style={[styles.td, { flex: 4 }]}>{l.description}</Text>
              <Text style={[styles.td, styles.right, { flex: 1 }]}>{l.quantity}</Text>
              <Text style={[styles.td, styles.right, { flex: 1.2 }]}>
                {formatMoney(l.unitAmount, props.currency)}
              </Text>
              <Text style={[styles.td, styles.right, { flex: 1 }]}>
                {formatMoney(l.tax, props.currency)}
              </Text>
              <Text style={[styles.td, styles.right, { flex: 1.2 }]}>
                {formatMoney(l.total, props.currency)}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.totals}>
          <View style={styles.totalsRow}>
            <Text>Subtotal</Text>
            <Text>{formatMoney(props.subtotal, props.currency)}</Text>
          </View>
          <View style={styles.totalsRow}>
            <Text>Tax</Text>
            <Text>{formatMoney(props.tax, props.currency)}</Text>
          </View>
          <View style={[styles.totalsRow, styles.totalsEmph]}>
            <Text>Total</Text>
            <Text>{formatMoney(props.total, props.currency)}</Text>
          </View>
          <View style={styles.totalsRow}>
            <Text style={styles.muted}>Paid</Text>
            <Text style={styles.muted}>{formatMoney(props.paid, props.currency)}</Text>
          </View>
          <View style={[styles.totalsRow, styles.totalsEmph]}>
            <Text>Balance</Text>
            <Text>{formatMoney(props.balance, props.currency)}</Text>
          </View>
        </View>

        {props.notes ? (
          <View style={styles.section}>
            <Text style={styles.label}>Notes</Text>
            <Text>{props.notes}</Text>
          </View>
        ) : null}
      </Page>
    </Document>
  );
}

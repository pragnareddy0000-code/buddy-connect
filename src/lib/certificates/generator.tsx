import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  Image,
  StyleSheet,
  renderToBuffer,
} from "@react-pdf/renderer";
import path from "path";
import fs from "fs";

// Exact standard A4 Landscape dimensions in points (72 points/inch)
const A4_WIDTH = 841.89;
const A4_HEIGHT = 595.28;

const styles = StyleSheet.create({
  page: {
    width: A4_WIDTH,
    height: A4_HEIGHT,
    position: "relative",
    padding: 0,
    margin: 0,
    fontFamily: "Helvetica",
  },
  backgroundImage: {
    position: "absolute",
    top: 0,
    left: 0,
    width: A4_WIDTH,
    height: A4_HEIGHT,
  },
  overlay: {
    position: "absolute",
    top: 272, // Centered in the open area between "THIS CERTIFICATE IS PRESENTED TO" and recognition text
    left: 60,
    right: 60,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    textAlign: "center",
  },
  recipientName: {
    fontSize: 21,
    fontFamily: "Helvetica-Bold",
    fontWeight: "bold",
    color: "#6E1018",
    textTransform: "uppercase",
    letterSpacing: 1.5,
    marginBottom: 4,
    maxWidth: 680,
  },
  rollNumber: {
    fontSize: 10.5,
    fontFamily: "Helvetica",
    color: "#333333",
    letterSpacing: 1.2,
    marginBottom: 4,
  },
  eventName: {
    fontSize: 13.5,
    fontFamily: "Helvetica-Bold",
    fontWeight: "bold",
    color: "#8B1E24",
    letterSpacing: 1.2,
    maxWidth: 680,
  },
});

export interface CertificateData {
  certificateId: string;
  recipientName: string;
  rollNumber?: string | null;
  eventName: string;
  certificateType?: "PARTICIPATION" | "MERIT" | "WINNER";
  college?: string | null;
  category?: string;
  eventDate?: string;
  positionText?: string;
}

export function CertificateDocument({
  data,
  backgroundSrc,
}: {
  data: CertificateData;
  backgroundSrc: string;
}) {
  return (
    <Document title={`Aaroh 2K26 Certificate - ${data.recipientName}`}>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <Image src={backgroundSrc} style={styles.backgroundImage} fixed />
        <View style={styles.overlay}>
          <Text style={styles.recipientName}>{data.recipientName}</Text>
          {data.rollNumber ? (
            <Text style={styles.rollNumber}>Roll No: {data.rollNumber}</Text>
          ) : null}
          <Text style={styles.eventName}>{data.eventName}</Text>
        </View>
      </Page>
    </Document>
  );
}

export async function generateCertificatePdfBuffer(
  data: CertificateData
): Promise<Buffer> {
  const imagePath = path.join(
    process.cwd(),
    "public",
    "images",
    "Certificate",
    "Aaroh-2k26 certificate.jpeg"
  );

  let backgroundSrc = imagePath;
  if (fs.existsSync(imagePath)) {
    const fileBuf = fs.readFileSync(imagePath);
    backgroundSrc = `data:image/jpeg;base64,${fileBuf.toString("base64")}`;
  }

  const doc = (
    <CertificateDocument data={data} backgroundSrc={backgroundSrc} />
  );
  return await renderToBuffer(doc);
}

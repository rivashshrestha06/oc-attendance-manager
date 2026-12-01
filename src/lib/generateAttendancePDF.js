import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";
import { supabase } from "./supabase";
import { registerPDFonts } from "./pdfFonts";

const defaultSettings = {
  postOrder: [],
  typography: {
    titleSize: 20,
    headingSize: 16,
    bodySize: 12,
    tableSize: 8,
    footerSize: 8,

    titleWeight: "Figtree-ExtraBold",
    headingWeight: "Figtree-Bold",
    bodyWeight: "Figtree-Regular",
    tableHeaderWeight: "Figtree-Bold",
    tableBodyWeight: "Figtree-Regular",
    footerWeight: "Figtree-Regular",

    titleAlignment: "center",
    detailsAlignment: "left",
    headingAlignment: "left",
    tableHeaderAlignment: "center",
    tableBodyAlignment: "left",
    footerAlignment: "center",
  },
  layout: {
    orientation: "portrait",
    includeComments: true,
    includeGuests: true,
  },
};

export async function generateAttendancePDF(event) {
  // 1. Fetch saved settings
  const { data: settingsData, error: settingsError } = await supabase
    .from("pdf_report_settings")
    .select("settings")
    .eq("id", "default")
    .maybeSingle();

  if (settingsError) throw settingsError;

  const savedSettings = settingsData?.settings || {};

  const settings = {
    ...defaultSettings,
    ...savedSettings,
    typography: {
      ...defaultSettings.typography,
      ...savedSettings.typography,
    },
    layout: {
      ...defaultSettings.layout,
      ...savedSettings.layout,
    },
  };

  const typography = settings.typography;

  // 2. Fetch OC attendance
  const { data: attendance, error: attendanceError } = await supabase
    .from("event_participants")
    .select(
      `
      member_id,
      attendance_status,
      comment,
      oc_members (
        name,
        crn,
        post
      )
    `,
    )
    .eq("event_id", event.id);

  if (attendanceError) throw attendanceError;

  // 3. Fetch external guests
  let guests = [];

  if (settings.layout.includeGuests) {
    const { data, error } = await supabase
      .from("event_guests")
      .select("name, attendance_status")
      .eq("event_id", event.id);

    if (error) throw error;

    guests = data || [];
  }

  const records = attendance || [];

  // 4. Calculate attendance summary
  const counts = {
    expected: records.length,
    present: records.filter((record) => record.attendance_status === "present")
      .length,
    absent: records.filter((record) => record.attendance_status === "absent")
      .length,
    late: records.filter((record) => record.attendance_status === "late")
      .length,
    pending: records.filter((record) => record.attendance_status === "pending")
      .length,
  };

  // 5. Sort members by saved post hierarchy
  const postOrder = settings.postOrder || [];

  records.sort((a, b) => {
    const postA = a.oc_members?.post || "";
    const postB = b.oc_members?.post || "";

    const indexA = postOrder.indexOf(postA);
    const indexB = postOrder.indexOf(postB);

    const orderA = indexA === -1 ? Number.MAX_SAFE_INTEGER : indexA;
    const orderB = indexB === -1 ? Number.MAX_SAFE_INTEGER : indexB;

    if (orderA !== orderB) return orderA - orderB;

    return (a.oc_members?.name || "").localeCompare(b.oc_members?.name || "");
  });

  // 6. Create PDF
  const doc = new jsPDF({
    orientation: settings.layout.orientation,
    unit: "mm",
    format: "a4",
  });

  await registerPDFonts(doc);

  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  const pink = [236, 32, 136];

  function setFont(weight) {
    doc.setFont(weight || "Figtree-Regular", "normal");
  }

  function writeAlignedText(text, y, alignment, weight, size) {
    setFont(weight);
    doc.setFontSize(size);

    let x = margin;

    if (alignment === "center") x = pageWidth / 2;
    if (alignment === "right") x = pageWidth - margin;

    doc.text(text, x, y, { align: alignment || "left" });
  }

  // 7. Institutional header
  setFont("Figtree-Bold");
  doc.setFontSize(12);
  doc.setTextColor(...pink);

  doc.text("EF HULT PRIZE AT", pageWidth / 2, 17, {
    align: "center",
  });

  setFont("Figtree-ExtraBold");
  doc.setFontSize(14);

  doc.text("KHWOPA ENGINEERING COLLEGE", pageWidth / 2, 24, {
    align: "center",
  });

  setFont("Figtree-Regular");
  doc.setFontSize(8);

  doc.text("2026-27 | 7th Edition", pageWidth / 2, 30, {
    align: "center",
  });

  doc.setDrawColor(...pink);
  doc.setLineWidth(0.6);
  doc.line(margin, 34, pageWidth - margin, 34);

  // 8. Report title
  doc.setTextColor(...pink);

  writeAlignedText(
    "Attendance Report",
    46,
    typography.titleAlignment,
    typography.titleWeight,
    typography.titleSize,
  );

  // 9. Event details
  const eventDetails = [
    { label: "Event:", value: event.title },
    { label: "Date:", value: event.event_date },
    ...(event.event_time ? [{ label: "Time:", value: event.event_time }] : []),
    ...(event.venue ? [{ label: "Venue:", value: event.venue }] : []),
  ];

  let y = 56;

  doc.setFontSize(typography.bodySize);
  doc.setTextColor(40, 40, 40);

  eventDetails.forEach(({ label, value }) => {
    const labelWidth = 17; // Fixed width for every label
    const valueX = margin + labelWidth;
    const availableWidth = contentWidth - labelWidth;

    setFont("Figtree-Bold");
    doc.setFontSize(typography.bodySize);
    doc.text(label, margin, y);

    setFont("Figtree-Regular");

    const valueLines = doc.splitTextToSize(String(value), availableWidth);

    doc.text(valueLines, valueX, y);

    y += Math.max(valueLines.length, 1) * 7;
  });
  if (event.description) {
    y += 3;

    setFont("Figtree-Italic");
    doc.setFontSize(typography.bodySize);
    doc.setTextColor(90, 90, 90);

    const descriptionLines = doc.splitTextToSize(
      event.description,
      contentWidth,
    );

    doc.text(descriptionLines, margin, y);

    y += descriptionLines.length * 5;
  }
  // 10. Attendance summary
  y += 5;
  doc.setTextColor(0, 0, 0);
  writeAlignedText(
    "Attendance Summary",
    y,
    typography.headingAlignment,
    typography.headingWeight,
    typography.headingSize,
  );

  autoTable(doc, {
    startY: y + 4,
    head: [["Expected", "Present", "Absent", "Late", "Pending"]],
    body: [
      [
        counts.expected,
        counts.present,
        counts.absent,
        counts.late,
        counts.pending,
      ],
    ],
    theme: "grid",
    margin: { left: margin, right: margin },
    styles: {
      font: typography.tableBodyWeight,
      fontSize: typography.tableSize,
      valign: "middle",
      halign: typography.tableBodyAlignment,
      cellPadding: 2.5,
      textColor: [40, 40, 40],
    },
    headStyles: {
      fillColor: [41, 37, 99], // #292563
      textColor: [255, 255, 255],
      font: settings.typography.tableHeaderWeight,
      fontStyle: "normal",
      valign: "middle",
      halign: settings.typography.tableHeaderAlignment,
      fontSize: settings.typography.tableSize,
    },
  });

  // 11. OC attendance register
  let tableY = doc.lastAutoTable.finalY + 9;
  doc.setTextColor(0, 0, 0);
  writeAlignedText(
    "OC Attendance Register",
    tableY,
    typography.headingAlignment,
    typography.headingWeight,
    typography.headingSize,
  );

  const tableHead = settings.layout.includeComments
    ? [["#", "Name", "CRN", "Designation", "Status", "Comment"]]
    : [["#", "Name", "CRN", "Designation", "Status"]];

  const tableBody = records.map((record, index) => {
    const member = record.oc_members || {};

    const row = [
      index + 1,
      member.name || "Unknown",
      member.crn || "-",
      member.post || "-",
      (record.attendance_status || "pending").toUpperCase(),
    ];

    if (settings.layout.includeComments) {
      row.push(record.comment || "-");
    }

    return row;
  });

  autoTable(doc, {
    startY: tableY + 4,
    head: tableHead,
    body: tableBody,
    theme: "grid",
    margin: { left: margin, right: margin },
    styles: {
      font: typography.tableBodyWeight,
      fontSize: typography.tableSize,
      halign: typography.tableBodyAlignment,
      valign: "middle",
      cellPadding: 2,
      overflow: "linebreak",
      textColor: [40, 40, 40],
    },
    headStyles: {
      fillColor: [41, 37, 99], // #292563
      textColor: [255, 255, 255],
      font: settings.typography.tableHeaderWeight,
      fontStyle: "normal",
      valign: "middle",
      halign: settings.typography.tableHeaderAlignment,
      fontSize: settings.typography.tableSize,
    },

    didParseCell: function (data) {
      if (data.section === "body" && data.column.index === 4) {
        const status = String(data.cell.raw).toUpperCase();

        if (status === "PRESENT") {
          data.cell.styles.textColor = [22, 163, 74];
          data.cell.styles.font = "Figtree-Bold";
        } else if (status === "ABSENT") {
          data.cell.styles.textColor = [220, 38, 38];
          data.cell.styles.font = "Figtree-Bold";
        }
      }
    },
  });

  // 12. External guests
  if (settings.layout.includeGuests && guests.length > 0) {
    const guestY = doc.lastAutoTable.finalY + 9;
    doc.setTextColor(0, 0, 0);
    writeAlignedText(
      "External Guests",
      guestY,
      typography.headingAlignment,
      typography.headingWeight,
      typography.headingSize,
    );

    autoTable(doc, {
      startY: guestY + 4,
      head: [["#", "Guest Name", "Attendance Status"]],
      body: guests.map((guest, index) => [
        index + 1,
        guest.name,
        (guest.attendance_status || "pending").toUpperCase(),
      ]),
      theme: "grid",
      margin: { left: margin, right: margin },
      styles: {
        font: typography.tableBodyWeight,
        fontSize: typography.tableSize,
        halign: typography.tableBodyAlignment,
        valign: "middle",
        cellPadding: 2,
        textColor: [40, 40, 40],
      },
      headStyles: {
        fillColor: [41, 37, 99], // #292563
        textColor: [255, 255, 255],
        font: settings.typography.tableHeaderWeight,
        fontStyle: "normal",
        valign: "middle",
        halign: settings.typography.tableHeaderAlignment,
        fontSize: settings.typography.tableSize,
      },

      didParseCell: function (data) {
        if (data.section === "body" && data.column.index === 2) {
          const status = String(data.cell.raw).toUpperCase();

          if (status === "PRESENT") {
            data.cell.styles.textColor = [22, 163, 74];
            data.cell.styles.font = "Figtree-Bold";
          } else if (status === "ABSENT") {
            data.cell.styles.textColor = [220, 38, 38];
            data.cell.styles.font = "Figtree-Bold";
          }
        }
      },
    });
  }

  // 13. Footer on every page
  const pageCount = doc.internal.getNumberOfPages();

  for (let page = 1; page <= pageCount; page++) {
    doc.setPage(page);

    setFont(typography.footerWeight);
    doc.setFontSize(typography.footerSize);
    doc.setTextColor(110, 110, 110);

    const footerY = doc.internal.pageSize.getHeight() - 8;

    const generatedText = `Generated on ${new Date().toLocaleString("en-GB", {
      timeZone: "Asia/Kathmandu",
    })}`;

    let footerX = margin;

    if (typography.footerAlignment === "center") {
      footerX = pageWidth / 2;
    } else if (typography.footerAlignment === "right") {
      footerX = pageWidth - margin;
    }

    doc.text(generatedText, footerX, footerY, {
      align: typography.footerAlignment,
    });

    doc.text(`Page ${page} of ${pageCount}`, pageWidth - margin, footerY, {
      align: "right",
    });
  }

  // 14. Download PDF
  const filename = `${event.title.replace(/[^a-z0-9]/gi, "_")}_Attendance.pdf`;

  doc.save(filename);
}

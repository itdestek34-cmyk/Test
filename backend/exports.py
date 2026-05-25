"""Excel & PDF export utilities."""
import io
from datetime import datetime
from typing import List
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, landscape
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer
from reportlab.lib.units import mm


INVENTORY_HEADERS = [
    ("kullanici", "Kullanıcı"),
    ("donanim_id", "Donanım ID"),
    ("kullanici_id", "Kullanıcı ID"),
    ("cihaz_cinsi", "Cihaz Cinsi"),
    ("company_name", "Şirket"),
    ("bolge", "Bölge"),
    ("marka_model", "Marka-Model"),
    ("seri_numarasi", "Seri No"),
    ("imei_1", "IMEI I"),
    ("imei_2", "IMEI II"),
    ("fatura_tarihi", "Fatura Tarihi"),
    ("tedarikci", "Tedarikçi"),
    ("windows_lisans", "Windows Lisans"),
    ("office_lisans", "Office Lisans"),
    ("aciklama", "Açıklama"),
]

SERVICE_HEADERS = [
    ("kullanici", "Kullanıcı"),
    ("donanim_id", "Donanım ID"),
    ("kullanici_id", "Kullanıcı ID"),
    ("cihaz_cinsi", "Cihaz Cinsi"),
    ("company_name", "Şirket"),
    ("bolge", "Bölge"),
    ("marka_model", "Marka-Model"),
    ("seri_numarasi", "Seri No"),
    ("imei_1", "IMEI I"),
    ("imei_2", "IMEI II"),
    ("sevk_tarihi", "Sevk Tarihi"),
    ("servis", "Servis"),
    ("durum", "Durum"),
    ("aciklama", "Açıklama"),
]


def to_excel(rows: List[dict], headers: list, title: str) -> bytes:
    wb = Workbook()
    ws = wb.active
    ws.title = title[:30]

    header_fill = PatternFill(start_color="0052CC", end_color="0052CC", fill_type="solid")
    header_font = Font(color="FFFFFF", bold=True)

    for col_idx, (_, label) in enumerate(headers, start=1):
        cell = ws.cell(row=1, column=col_idx, value=label)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = Alignment(horizontal="center", vertical="center")

    for row_idx, item in enumerate(rows, start=2):
        for col_idx, (key, _) in enumerate(headers, start=1):
            ws.cell(row=row_idx, column=col_idx, value=item.get(key, "") or "")

    # auto-width
    for col_idx, (_, label) in enumerate(headers, start=1):
        max_len = len(label)
        for item in rows:
            val = str(item.get(headers[col_idx - 1][0], "") or "")
            if len(val) > max_len:
                max_len = len(val)
        ws.column_dimensions[ws.cell(row=1, column=col_idx).column_letter].width = min(max_len + 2, 40)

    buf = io.BytesIO()
    wb.save(buf)
    buf.seek(0)
    return buf.read()


def to_pdf(rows: List[dict], headers: list, title: str) -> bytes:
    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=landscape(A4),
        leftMargin=10 * mm,
        rightMargin=10 * mm,
        topMargin=12 * mm,
        bottomMargin=12 * mm,
    )
    styles = getSampleStyleSheet()
    story = []
    story.append(Paragraph(f"<b>{title}</b>", styles["Title"]))
    story.append(Paragraph(datetime.now().strftime("%d.%m.%Y %H:%M"), styles["Normal"]))
    story.append(Spacer(1, 8))

    table_data = [[h[1] for h in headers]]
    for item in rows:
        table_data.append([str(item.get(k, "") or "") for k, _ in headers])

    tbl = Table(table_data, repeatRows=1)
    tbl.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#0052CC")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 7),
                ("GRID", (0, 0), (-1, -1), 0.25, colors.HexColor("#E2E8F0")),
                ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
                ("ROWBACKGROUNDS", (0, 1), (-1, -1), [colors.white, colors.HexColor("#F8FAFC")]),
            ]
        )
    )
    story.append(tbl)
    doc.build(story)
    buf.seek(0)
    return buf.read()

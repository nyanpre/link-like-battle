#!/usr/bin/env python3
"""
Export current Link! Like! Battle! CSV/JSON game data into a clean,
styled Excel workbook (`link_like_battle_database.xlsx`) using only Python stdlib.
"""
import csv
import json
import os
import zipfile
from xml.sax.saxutils import escape

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTPUT_XLSX = os.path.join(ROOT, "link_like_battle_database.xlsx")


def col_letter(idx: int) -> str:
    res = ""
    while idx > 0:
        idx, rem = divmod(idx - 1, 26)
        res = chr(65 + rem) + res
    return res


def read_csv_rows(filename: str) -> list[list[str]]:
    path = os.path.join(ROOT, filename)
    with open(path, "r", encoding="utf-8-sig", newline="") as f:
        return list(csv.reader(f))


def read_cards_from_json() -> list[list[str]]:
    path = os.path.join(ROOT, "frontend", "src", "data.json")
    with open(path, "r", encoding="utf-8") as f:
        cards = json.load(f)
    headers = [
        "歌唱",
        "センター",
        "作中時期",
        "曲名",
        "コスト",
        "効果1",
        "効果1 タイプ",
        "効果2",
        "効果2 タイプ",
        "パワー",
        "シールド",
        "ヒール",
        "ダメージ",
    ]
    rows = [headers]
    for card in cards:
        rows.append([str(card.get(h, "") if card.get(h, "") is not None else "") for h in headers])
    return rows


def estimate_col_width(text: str) -> float:
    max_line = 0.0
    for line in text.splitlines() or [""]:
        w = 0.0
        for ch in line:
            w += 2.0 if ord(ch) > 127 else 1.05
        if w > max_line:
            max_line = w
    return max_line


def build_sheet_xml(rows: list[list[str]]) -> str:
    if not rows:
        rows = [[""]]

    num_cols = max(len(r) for r in rows)
    col_widths = [10.0] * num_cols
    for r in rows:
        for ci, val in enumerate(r):
            w = estimate_col_width(val) + 3.0
            if w > col_widths[ci]:
                col_widths[ci] = min(w, 46.0)

    cols_xml = "".join(
        f'<col min="{i + 1}" max="{i + 1}" width="{w:.1f}" customWidth="1"/>'
        for i, w in enumerate(col_widths)
    )

    row_xml_parts = []
    for ri, r in enumerate(rows, start=1):
        is_header = ri == 1
        cells = []
        for ci in range(num_cols):
            val = r[ci] if ci < len(r) else ""
            ref = f"{col_letter(ci + 1)}{ri}"
            style_id = 1 if is_header else 2
            # Store pure integers as numeric cells for Excel sorting/filtering
            if not is_header and val.isdigit():
                cells.append(f'<c r="{ref}" s="{style_id}"><v>{val}</v></c>')
            else:
                cells.append(
                    f'<c r="{ref}" t="inlineStr" s="{style_id}"><is><t xml:space="preserve">{escape(val)}</t></is></c>'
                )
        row_xml_parts.append(f'<row r="{ri}">{"".join(cells)}</row>')

    last_ref = f"{col_letter(num_cols)}{len(rows)}"
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        '<sheetViews><sheetView workbookViewId="0">'
        '<pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/>'
        "</sheetView></sheetViews>"
        '<sheetFormatPr defaultRowHeight="20"/>'
        f"<cols>{cols_xml}</cols>"
        f'<sheetData>{"".join(row_xml_parts)}</sheetData>'
        f'<autoFilter ref="A1:{last_ref}"/>'
        "</worksheet>"
    )


def build_styles_xml() -> str:
    return (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
        '<fonts count="2">'
        '<font><sz val="10"/><name val="Yu Gothic UI"/></font>'
        '<font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Yu Gothic UI"/></font>'
        "</fonts>"
        '<fills count="3">'
        '<fill><patternFill patternType="none"/></fill>'
        '<fill><patternFill patternType="gray125"/></fill>'
        '<fill><patternFill patternType="solid"><fgColor rgb="FF0F172A"/><bgColor indexed="64"/></patternFill></fill>'
        "</fills>"
        '<borders count="2">'
        "<border><left/><right/><top/><bottom/><diagonal/></border>"
        '<border>'
        '<left style="thin"><color rgb="FFE2E8F0"/></left>'
        '<right style="thin"><color rgb="FFE2E8F0"/></right>'
        '<top style="thin"><color rgb="FFE2E8F0"/></top>'
        '<bottom style="thin"><color rgb="FFE2E8F0"/></bottom>'
        "<diagonal/>"
        "</border>"
        "</borders>"
        '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
        '<cellXfs count="3">'
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
        '<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1">'
        '<alignment horizontal="center" vertical="center" wrapText="1"/></xf>'
        '<xf numFmtId="0" fontId="0" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1">'
        '<alignment vertical="top" wrapText="1"/></xf>'
        "</cellXfs>"
        "</styleSheet>"
    )


def export_workbook():
    sheets = [
        ("カード一覧", read_cards_from_json()),
        ("効果タイプ", read_csv_rows("type.csv")),
        ("ターン表", read_csv_rows("ターン表.csv")),
    ]

    content_types = [
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
        '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">',
        '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>',
        '<Default Extension="xml" ContentType="application/xml"/>',
        '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>',
        '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>',
    ]
    wb_sheets = []
    wb_rels = [
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>',
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">',
        '<Relationship Id="rIdStyles" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>',
    ]

    for idx, (name, _) in enumerate(sheets, start=1):
        content_types.append(
            f'<Override PartName="/xl/worksheets/sheet{idx}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
        )
        wb_sheets.append(f'<sheet name="{escape(name)}" sheetId="{idx}" r:id="rId{idx}"/>')
        wb_rels.append(
            f'<Relationship Id="rId{idx}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet{idx}.xml"/>'
        )

    content_types.append("</Types>")
    wb_rels.append("</Relationships>")

    root_rels = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
        '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
        "</Relationships>"
    )

    workbook_xml = (
        '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
        '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
        'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
        f'<sheets>{"".join(wb_sheets)}</sheets>'
        "</workbook>"
    )

    with zipfile.ZipFile(OUTPUT_XLSX, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr("[Content_Types].xml", "".join(content_types))
        zf.writestr("_rels/.rels", root_rels)
        zf.writestr("xl/workbook.xml", workbook_xml)
        zf.writestr("xl/_rels/workbook.xml.rels", "".join(wb_rels))
        zf.writestr("xl/styles.xml", build_styles_xml())
        for idx, (_, rows) in enumerate(sheets, start=1):
            zf.writestr(f"xl/worksheets/sheet{idx}.xml", build_sheet_xml(rows))

    print(f"Exported {OUTPUT_XLSX} ({os.path.getsize(OUTPUT_XLSX)} bytes, {len(sheets)} sheets)")


if __name__ == "__main__":
    export_workbook()

from __future__ import annotations

import zipfile
from pathlib import Path

import pandas as pd

from .common import EngineError, Result, first_input


def run_tables(job_dir: Path, options: dict, timeout: int) -> Result:
    src = first_input(job_dir)
    from docling.document_converter import DocumentConverter

    converter = DocumentConverter()
    try:
        result = converter.convert(str(src))
    except Exception as exc:  # noqa: BLE001
        raise EngineError(f"table extraction failed: {exc}") from exc

    frames: list[pd.DataFrame] = []
    document = result.document
    for table in getattr(document, "tables", []) or []:
        try:
            frame = table.export_to_dataframe()
        except Exception:  # noqa: BLE001
            continue
        if frame is None or frame.empty:
            continue
        frames.append(frame)

    if not frames:
        raise EngineError(
            "No tables found. If this is a photo or a scanned statement, "
            "run Searchable PDF first, then try again."
        )

    xlsx = job_dir / "tables.xlsx"
    with pd.ExcelWriter(xlsx, engine="openpyxl") as writer:
        for index, frame in enumerate(frames, start=1):
            name = f"Table {index}"[:31]
            frame.to_excel(writer, sheet_name=name, index=False)

    csv_dir = job_dir / "csv"
    csv_dir.mkdir(exist_ok=True)
    csv_paths = []
    if len(frames) == 1:
        csv_path = csv_dir / "tables.csv"
        frames[0].to_csv(csv_path, index=False)
        csv_paths.append(csv_path)
    else:
        for index, frame in enumerate(frames, start=1):
            csv_path = csv_dir / f"table-{index}.csv"
            frame.to_csv(csv_path, index=False)
            csv_paths.append(csv_path)

    zipped = job_dir / "tables.zip"
    with zipfile.ZipFile(zipped, "w", compression=zipfile.ZIP_DEFLATED) as archive:
        archive.write(xlsx, arcname="tables.xlsx")
        for path in csv_paths:
            archive.write(path, arcname=path.name)

    warning = None
    if len(frames) == 1:
        warning = "One table extracted. Excel and CSV are in the zip."
    else:
        warning = f"{len(frames)} tables extracted. Each sheet and CSV is in the zip."
    return Result(output=zipped, download_name="tables.zip", warning=warning)

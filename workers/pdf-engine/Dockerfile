FROM python:3.12-slim-bookworm

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    OMP_NUM_THREADS=2 \
    MKL_NUM_THREADS=2 \
    HF_HOME=/models/hf \
    DOCLING_CACHE_DIR=/models/docling \
    EASYOCR_MODULE_PATH=/models/easyocr \
    JOB_DIR=/data/jobs

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        tesseract-ocr \
        tesseract-ocr-eng \
        tesseract-ocr-osd \
        tesseract-ocr-fra \
        tesseract-ocr-deu \
        tesseract-ocr-spa \
        tesseract-ocr-por \
        tesseract-ocr-ita \
        ghostscript \
        qpdf \
        pngquant \
        unpaper \
        poppler-utils \
        libreoffice-nogui \
        fonts-liberation \
        libgl1 \
        libglib2.0-0 \
        libgomp1 \
        ca-certificates \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /data/jobs /models/hf /models/docling /models/easyocr

WORKDIR /app
COPY workers/pdf-engine/requirements.txt /app/requirements.txt
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir torch==2.5.1 --index-url https://download.pytorch.org/whl/cpu \
    && pip install --no-cache-dir -r /app/requirements.txt

COPY workers/pdf-engine/worker.py /app/worker.py
COPY workers/pdf-engine/runners /app/runners

CMD ["sh", "-c", "rq worker pdf --url \"$REDIS_URL\""]

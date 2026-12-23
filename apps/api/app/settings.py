from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=None, extra="ignore")

    redis_url: str = "redis://127.0.0.1:6379/0"
    job_dir: str = "/data/jobs"
    web_dir: str = "/app/web"
    max_upload_bytes: int = 40 * 1024 * 1024
    job_ttl_seconds: int = 900
    fail_ttl_seconds: int = 600
    rate_limit_jobs: int = 8
    rate_limit_window: int = 3600
    max_concurrent_per_ip: int = 1
    max_queue_depth: int = 8
    max_pages: int = 200
    min_disk_mb: int = 512
    version: str = "0.2.0"
    queue_name: str = "pdf"


settings = Settings()

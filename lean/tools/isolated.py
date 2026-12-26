"""Run explicit Lean compiler commands in disposable project sandboxes."""
import subprocess
import tempfile


def sandbox(project, compiler, job, cache, command, seconds=180):
    """Allow project writes only to the disposable Lake tree. Never share the host environment."""
    args = [
        "bwrap", "--unshare-all", "--die-with-parent", "--new-session", "--clearenv",
        "--ro-bind", "/usr", "/usr", "--symlink", "usr/bin", "/bin",
        "--symlink", "usr/lib", "/lib", "--symlink", "usr/lib64", "/lib64",
        "--proc", "/proc", "--dev", "/dev", "--tmpfs", "/tmp", "--dir", "/tmp/home",
        "--setenv", "HOME", "/tmp/home", "--setenv", "PATH", "/lean/bin:/usr/bin:/bin",
        "--setenv", "LEAN_NUM_THREADS", "3", "--setenv", "MATHLIB_CACHE_DIR", "/cache",
        "--setenv", "GIT_CONFIG_NOSYSTEM", "1", "--setenv", "GIT_TERMINAL_PROMPT", "0",
        "--ro-bind", compiler, "/lean", "--ro-bind", job, "/job",
        "--ro-bind", cache, "/cache", "--ro-bind", project, "/project",
        "--bind", project / ".lake", "/project/.lake", "--chdir", "/project",
        "--", "prlimit", "--as=34359738368", "--cpu=" + str(seconds),
        "--fsize=600000000", "--", *command,
    ]
    with tempfile.TemporaryFile() as logs:
        result = subprocess.run(args, env={"PATH": "/usr/bin:/bin"}, stdin=subprocess.DEVNULL,
                                stdout=logs, stderr=logs, timeout=seconds)
        length = logs.tell()
        if result.returncode:
            logs.seek(max(0, length - 2048))
            tail = repr(logs.read()).replace("::", ": :").replace("##[", "# #[")
            raise RuntimeError("Isolated command failed: " + tail)
        if length > 2097152:
            raise ValueError("Isolated output size limit")
        logs.seek(0)
        return logs.read()

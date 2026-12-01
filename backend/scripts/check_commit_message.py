"""Validate the shape of a commit message against AGENTS.md.

The message must be a single subject line: ``<prefix>: <2-6 word description>``,
at most 72 characters, with no body, trailers, or bullet lists.
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

ALLOWED_PREFIXES = (
    "feat",
    "fix",
    "test",
    "docs",
    "refactor",
    "chore",
    "perf",
    "build",
)
SUBJECT_PATTERN = re.compile(r"^(?P<prefix>[a-z]+): (?P<description>.+)$")
EXEMPT_PREFIXES = ("Merge ", "Revert ", "fixup! ", "squash! ")
MAX_LENGTH = 72
MIN_WORDS = 2
MAX_WORDS = 6


def read_message(path: Path) -> list[str]:
    """Read a commit message file and drop comment lines.

    Args:
        path: Location of the ``COMMIT_EDITMSG``-style file.

    Returns:
        Non-empty, non-comment lines in the order they appear.
    """
    lines = path.read_text(encoding="utf-8").splitlines()
    return [line for line in lines if line.strip() and not line.startswith("#")]


def validate(lines: list[str]) -> list[str]:
    """Validate commit message shape and collect every violation.

    Args:
        lines: Non-empty, non-comment lines from the commit message file.

    Returns:
        A list of human-readable problems; empty when the message is valid.
    """
    if not lines:
        return ["commit message is empty"]

    subject = lines[0]
    if subject.startswith(EXEMPT_PREFIXES):
        return []

    problems: list[str] = []
    if len(lines) > 1:
        problems.append("message must be the subject only; remove the body")

    if len(subject) > MAX_LENGTH:
        problems.append(f"subject is {len(subject)} chars; limit is {MAX_LENGTH}")

    match = SUBJECT_PATTERN.match(subject)
    if match is None:
        problems.append("subject must look like '<prefix>: <description>'")
        return problems

    prefix = match.group("prefix")
    if prefix not in ALLOWED_PREFIXES:
        allowed = ", ".join(ALLOWED_PREFIXES)
        problems.append(f"unknown prefix '{prefix}'; use one of: {allowed}")

    word_count = len(match.group("description").split())
    if not MIN_WORDS <= word_count <= MAX_WORDS:
        problems.append(f"description has {word_count} words; allowed {MIN_WORDS}-{MAX_WORDS}")

    return problems


def main(argv: list[str]) -> int:
    """Run the commit message check as a ``commit-msg`` hook.

    Args:
        argv: Command-line arguments; ``argv[1]`` is the message file path.

    Returns:
        ``0`` when the message is valid, ``1`` when it is rejected.
    """
    if len(argv) < 2:
        sys.stderr.write("usage: check_commit_message.py <commit-msg-file>\n")
        return 1

    problems = validate(read_message(Path(argv[1])))
    if not problems:
        return 0

    for problem in problems:
        sys.stderr.write(f"commit message rejected: {problem}\n")
    return 1


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))

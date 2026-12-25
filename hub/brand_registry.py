"""Validation helpers for the authenticated Brand Studio registry.

The public identity plan is the immutable baseline. Admin edits may change display
copy and approved color tokens, but cannot add, remove, reorder, or reassign projects.
"""
import re

HEX = re.compile(r"^#[0-9A-Fa-f]{6}$")
SLUG = re.compile(r"^[a-z0-9][a-z0-9-]{0,39}$")
MAX_PROJECTS = 40


class RegistryError(ValueError):
    pass


def validate_registry(plan, payload):
    """Return a normalized registry or raise RegistryError.

    The plan controls stable IDs, slugs, groups, destinations and ordering.
    Mutable presentation fields are name, description, color and highlight.
    """
    if not isinstance(plan, dict) or not isinstance(payload, dict):
        raise RegistryError("invalid-registry")
    baseline = plan.get("projects")
    proposed = payload.get("projects")
    if not isinstance(baseline, list) or not isinstance(proposed, list):
        raise RegistryError("invalid-project-list")
    if not 1 <= len(baseline) <= MAX_PROJECTS or len(proposed) != len(baseline):
        raise RegistryError("project-count-mismatch")

    by_id = {}
    for item in proposed:
        if not isinstance(item, dict):
            raise RegistryError("invalid-project")
        pid = str(item.get("id", ""))
        if pid in by_id:
            raise RegistryError("duplicate-id")
        by_id[pid] = item

    out = []
    for base in baseline:
        pid = str(base.get("id", ""))
        item = by_id.get(pid)
        if not item or str(item.get("slug", "")) != str(base.get("slug", "")):
            raise RegistryError("identity-mismatch")
        if item.get("group", base.get("group")) != base.get("group"):
            raise RegistryError("group-is-immutable")
        if item.get("site", base.get("site")) != base.get("site"):
            raise RegistryError("site-is-immutable")
        if item.get("github", base.get("github")) != base.get("github"):
            raise RegistryError("repository-is-immutable")

        slug = str(base.get("slug", ""))
        if not SLUG.fullmatch(slug):
            raise RegistryError("invalid-baseline-slug")
        name = str(item.get("name", base.get("name", ""))).strip()
        description = str(item.get("description", base.get("description", ""))).strip()
        color = str(item.get("color", base.get("color", ""))).upper()
        highlight = str(item.get("highlight", base.get("highlight", ""))).upper()
        if not name or len(name) > 100 or len(description) > 240:
            raise RegistryError("invalid-display-copy")
        if not HEX.fullmatch(color) or not HEX.fullmatch(highlight):
            raise RegistryError("invalid-color")
        out.append({
            "id": pid,
            "slug": slug,
            "group": base.get("group"),
            "name": name,
            "description": description,
            "color": color,
            "highlight": highlight,
            "site": base.get("site"),
            "github": base.get("github"),
        })
    if set(by_id) != {str(x.get("id", "")) for x in baseline}:
        raise RegistryError("unknown-identity")
    return {"schema": 1, "projects": out}

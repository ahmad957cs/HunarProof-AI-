def deterministic_summary(worker_name, profile, evidence, gap):
    s = gap.get("summary", {}) if gap else {}
    cats = {}
    for e in evidence:
        cats[e.category] = cats.get(e.category, 0) + 1
    cat_str = ", ".join(f"{k}: {v}" for k, v in sorted(cats.items())) or "none yet"
    return (f"{worker_name} has submitted {len(evidence)} evidence item(s) ({cat_str}) for recognition of prior learning "
            f"in the Solar PV pilot. Profile completion is {profile.profile_completion if profile else 0}%. "
            f"Against the clearly-labelled demo criteria, {s.get('covered',0)} of {s.get('total_criteria',0)} criteria are "
            f"partially supported by mapped evidence, {s.get('partial',0)} are potentially relevant, and "
            f"{s.get('missing',0)} still need evidence. This summary is generated deterministically from submitted data; "
            f"it does not approve, certify, or prove competence, and an assessor must review the original evidence.")

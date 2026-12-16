def build_agreement_text(
    *,
    vacancy,
    careseeker,
    caretaker_user,
    agreed_price,
    start_date,
    end_date,
    work_schedule,
    tasks,
    special_terms,
    template=None,
):
    context = {
        "careseeker_name": careseeker.name,
        "caretaker_name": caretaker_user.name,
        "vacancy_title": vacancy.title,
        "location": vacancy.location,
        "amount": agreed_price,
        "start_date": start_date,
        "end_date": end_date,
        "work_schedule": work_schedule or "To be agreed",
        "tasks": tasks or "General care duties as discussed between both parties.",
        "special_terms": special_terms or "None",
    }

    if template and template.body:
        try:
            return template.body.format(**context)
        except (KeyError, ValueError, IndexError):
            pass

    return (
        "CARE SERVICE AGREEMENT\n\n"
        f"This agreement is made between {careseeker.name} (Careseeker) and "
        f"{caretaker_user.name} (Caretaker) for the position of {vacancy.title}.\n\n"
        f"Work location: {vacancy.location}\n"
        f"Agreed monthly price: Rs. {agreed_price}\n"
        f"Start date: {start_date}\n"
        f"End date: {end_date}\n"
        f"Work schedule: {work_schedule or 'To be agreed'}\n\n"
        "Tasks and responsibilities:\n"
        f"{tasks or 'General care duties as discussed between both parties.'}\n\n"
        "Special terms:\n"
        f"{special_terms or 'None'}\n\n"
        "Both parties agree to communicate honestly, follow the agreed schedule, "
        "and raise any concern through the Aashrya dispute process."
    )

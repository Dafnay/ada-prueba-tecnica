#!/usr/bin/env python3
"""
Genera V2__seed_data.sql de forma determinista (misma semilla → mismo SQL).

Uso (desde /backend):
    python3 scripts/generate_seed.py

Datos 100 % ficticios: hoteles, compañías, personas y NC inventados.
Las fechas del SQL se generan respecto a REF_DATE; al arrancar la API se
desplazan hasta el día actual (migración Flyway V3 lee ref_date= de este SQL).
"""
from __future__ import annotations

import random
from datetime import date, datetime, timedelta
from pathlib import Path

SEED = 20261124
REF_DATE = date(2026, 11, 24)
# Cierres e historial no llegan al día de referencia: como mucho el día anterior a las 18:00.
MAX_CHANGED_AT = datetime(REF_DATE.year, REF_DATE.month, REF_DATE.day, 18, 0, 0) - timedelta(days=1)
WORK_START_HOUR = 8
WORK_END_HOUR = 19
N_HOTELS = 8
N_AUDITS = 60
N_ISSUES = 400

OUT = Path(__file__).resolve().parents[1] / "src/main/resources/db/migration/V2__seed_data.sql"

HOTELS = [
    (1, "Hotel Cardumen de Tiza", "Cádiz", "Brisalta Hospedajes"),
    (2, "Hotel Tórtola Violeta", "Santander", "Alcornoque Hoteles"),
    (3, "Resort Cala del Tintero", "Carboneras", "Estelas del Poniente"),
    (4, "Hotel Yeso y Jaramago", "Teruel", "Posadas de Arcilla"),
    (5, "Hotel Farol de Esparto", "Cuenca", "Colección Esparto"),
    (6, "Hotel Muelle de Anís", "Gijón", "Norte Brumoso"),
    (7, "Hotel Reloj de Huerta", "Murcia", "Huertas y Cal"),
    (8, "Hotel Lapa de Pizarra", "Viveiro", "Ría Mansa Hoteles"),
]

PLANTILLAS = [
    "ADA Higiene alimentaria",
    "ADA Habitaciones",
    "ADA Piscina y spa",
    "ADA Seguridad e higiene",
    "ADA Prevención de legionela",
    "ADA Economato y almacenes",
    "ADA Auditoría integral",
]

PLANTILLA_SECCIONES = {
    "ADA Higiene alimentaria": ["COCINA", "ALMACEN"],
    "ADA Habitaciones": ["HABITACIONES"],
    "ADA Piscina y spa": ["PISCINA"],
    "ADA Seguridad e higiene": ["SEGURIDAD"],
    "ADA Prevención de legionela": ["LEGIONELLA"],
    "ADA Economato y almacenes": ["ALMACEN"],
    "ADA Auditoría integral": ["COCINA", "HABITACIONES", "PISCINA", "SEGURIDAD", "LEGIONELLA", "ALMACEN"],
}

AUDITORES = [
    "Idoia Cebrián",
    "Eneko Irigoyen",
    "Aránzazu Pellicer",
    "Fermín Ocaña",
    "Nagore Zubizarreta",
    "Teodoro Alcaraz",
]

AUDITOR_USUARIO = {
    "Idoia Cebrián": "idoia.cebrian",
    "Eneko Irigoyen": "eneko.irigoyen",
    "Aránzazu Pellicer": "aranzazu.pellicer",
    "Fermín Ocaña": "fermin.ocana",
    "Nagore Zubizarreta": "nagore.zubizarreta",
    "Teodoro Alcaraz": "teodoro.alcaraz",
}

SECTIONS = ["COCINA", "HABITACIONES", "PISCINA", "SEGURIDAD", "LEGIONELLA", "ALMACEN"]
PRIORITIES = ["LOW", "MEDIUM", "HIGH", "CRITICAL"]

RESPONSABLES = {
    "COCINA": ["Begoña Salvatierra", "Octavio Requena", "Lidón Amador"],
    "HABITACIONES": ["Soraya Villuendas", "Héctor Pañeda", "Mireia Codina"],
    "PISCINA": ["Iñigo Castañeda", "Olalla Rebollo", "Fermina Mayo"],
    "SEGURIDAD": ["Xiana Lamas", "Gregorio Infantes", "Ainara Torralba"],
    "LEGIONELLA": ["Rosendo Vílchez", "Elodia Jara", "Maximiliano Cerdá"],
    "ALMACEN": ["Covadonga Riera", "Aníbal Seseña", "Estrella Hoyos"],
}

TITLES = {
    "COCINA": [
        ("Temperatura de cámara frigorífica fuera de rango", "La cámara de lácteos registró {temp} °C durante la auditoría, por encima del límite de 4 °C. No había registro de incidencias en las últimas 48 h."),
        ("Falta de jabón en lavamanos de cocina", "El dispensador del lavamanos de salidas estaba vacío y no había recambio inmediato. Riesgo de contaminación cruzada en el flujo sucio-limpio."),
        ("Tablas de corte con surcos profundos", "Varias tablas de color no identificable presentaban surcos que impiden una limpieza efectiva. Se recomienda sustitución."),
        ("Aceite de freidora con polaridad elevada", "El test de polaridad superó el umbral marcado por la plantilla. El aceite no se había filtrado en el turno de comida."),
        ("Alimentos sin etiquetado de elaboración", "Tarrinas de salsas en el abatidor sin fecha ni responsable. No se puede garantizar FIFO ni trazabilidad."),
        ("Trampas de grasa sin registro de limpieza", "El cuarto de basuras de cocina no dispone de evidencia de la última limpieza de la trampa. Olor evidente."),
        ("Personal sin cofia completa", "Dos auxiliares manipulaban ensaladas con el cabello parcialmente cubierto. El procedimiento interno exige cofia y mascarilla en frío."),
        ("Termómetro de sonda sin verificación", "El termómetro usado en regeneración no tiene contraste reciente. Lecturas de plato caliente poco fiables."),
        ("Separación sucio-limpio insuficiente en plonge", "La zona de fregado comparte superficie con el emplatado de postres. Riesgo de salpicaduras."),
        ("Falta de registro de descongelación", "Piezas de pescado descongelando a temperatura ambiente sobre meseta. No hay evidencia de descongelación controlada."),
    ],
    "HABITACIONES": [
        ("Dispensadores de amenidades vacíos", "En {n} habitaciones revisadas faltaba jabón o gel. El carro de habitaciones no tenía stock de recambio."),
        ("Moqueta con manchas no tratadas", "Habitación de revisión con manchas antiguas en moqueta junto al minibar. No consta parte a mantenimiento."),
        ("Amenities de cortesía caducados", "Kit dental con fecha de caducidad superada en el baño de una suite. El control de caducidades no llega a minibar/baño."),
        ("Falta de protección en vaso de baño", "Vaso reutilizable sin envoltorio higiénico. El estándar ADA exige protección o vaso de un solo uso."),
        ("Limpieza deficiente de zonas altas", "Polvo visible en cornisa y detector. El check-list de salida de habitaciones no incluye zonas altas."),
        ("Ropa de cama con roturas", "Sábana bajera con deshilachado en esquina. El criterio de rechazo de lencería no se está aplicando."),
        ("Minibar sin registro de temperaturas", "Nevera de habitación a 12 °C con lácteos. No hay pauta de revisión diaria."),
        ("Alfombrilla de baño húmeda reutilizada", "Alfombrilla con olor a humedad en habitación marcada como salida. Posible reutilización sin lavado."),
        ("Información de evacuación ilegible", "Plano de evacuación decolorado detrás de la puerta. El huésped no podría seguir la ruta con claridad."),
        ("Falta de bolsa para ropa sucia de servicio", "El office de planta no tenía bolsas identificadas para lencería sucia. Mezcla con residuo general."),
    ],
    "PISCINA": [
        ("Cloro libre por debajo de 0,5 ppm", "Vaso principal: cloro libre {ppm} ppm y pH {ph}. El parte de piscina de la mañana no se había cubierto."),
        ("Vaso infantil sin termómetro visible", "No hay termómetro en el vaso de chapoteo. El procedimiento exige lectura cada 2 h en temporada."),
        ("Rejilla perimetral rota", "Tramo de 40 cm de rejilla levantada en el lado de hamacas. Riesgo de tropiezo y de acceso al canal."),
        ("Botiquín de piscina incompleto", "Faltan gasas estériles y suero. La última revisión del botiquín data de más de 90 días."),
        ("Agua turbia en vaso de hidromasaje", "Turbidez evidente; el ciclo de filtración se había reducido por ruido del motor. Sin aviso a recepción."),
        ("Socorrista sin visibilidad completa del vaso", "Puesto de vigilancia con sombrilla y carro de toallas bloqueando el ángulo. Incumple el plan de vigilancia."),
        ("Duchas de playa sin dosificación de jabón", "Las tres duchas exteriores sin jabón ni señalética de uso obligatorio antes del baño."),
        ("Registro de pH con huecos", "El cuaderno de piscina tiene tres días consecutivos sin lecturas de tarde. Coincide con cambio de turno."),
        ("Vallado de vaso técnico accesible", "Puerta del local de bombas sin candado. Productos químicos visibles desde el pasillo de personal."),
        ("Falta de flotador salvavidas", "El aro salvavidas del vaso principal no estaba en su soporte. Se localizó en el almacén de hamacas."),
    ],
    "SEGURIDAD": [
        ("Extintor con presión en zona roja", "Extintor de pasillo de planta 2 con manómetro en zona de recarga. La revisión trimestral no lo detectó."),
        ("Salida de emergencia bloqueada", "Carro de lencería aparcado delante de la salida de emergencia del office. El recorte de luz de emergencia estaba cubierto."),
        ("Alumbrado de emergencia fundido", "Dos luminarias de emergencia de escalera B no encienden en test. Sin orden de trabajo abierta."),
        ("Botiquín de recepción caducado", "Varias gasas y antiséptico fuera de fecha. No hay responsable asignado del botiquín de lobby."),
        ("Cámara CCTV de parking fuera de servicio", "Cámara 4 sin imagen desde hace, según recepción, «varios días». No hay registro en mantenimiento."),
        ("Falta de identificación de personal externo", "Técnico de vending en house sin acreditación visible ni registro en libro de visitas."),
        ("Puerta corta-fuegos con retenedor improvisado", "Cuña de madera en planta 1 impide el cierre de la puerta RF. Riesgo en caso de incendio."),
        ("Plan de autoprotección no accesible", "El ejemplar de recepción está incompleto (faltan anexos de planos). El de dirección está desactualizado (2023)."),
        ("Extintor sin precinto", "Extintor de cocina sin precinto ni etiqueta de última revisión visible."),
        ("Ruta de evacuación sin señalización fotoluminiscente", "Tramo de sótano hacia el punto de reunión sin señales. En corte de luz la ruta no es evidente."),
    ],
    "LEGIONELLA": [
        ("ACS por debajo de 50 °C en punto distante", "El grifo de la habitación 412 registró {temp} °C tras 1 min. El acumulador marcaba 58 °C: posible mezcla o retorno insuficiente."),
        ("Falta de registro de purgas de duchas", "Habitaciones de poco uso sin evidencia de purga semanal. El plan de prevención lo exige."),
        ("Depósito de ACS sin inspección interior en plazo", "La última inspección interior supera los 12 meses. Hay incrustación visible en la boca de hombre."),
        ("Cloro residual en AFCH no detectable", "Punto de red de agua fría de consumo humano sin residual. El tratamiento de la acometida no se está verificando."),
        ("Brazaletes de ducha con biofilm", "Almohadillas antical de varias duchas con biofilm. No hay pauta de desmontaje y desinfección."),
        ("Fuente ornamental sin tratamiento", "Estanque de lobby con agua estancada y sin registro de cloro. Es un punto de riesgo aerosolizable."),
        ("Falta de plano actualizado de red de agua", "El plano de la red no incluye la ampliación del spa de 2025. Dificulta el muestreo representativo."),
        ("Torre de refrigeración sin boletín reciente", "El último análisis de legionela de la torre supera el intervalo contractual. No hay acción correctora abierta."),
        ("Grifos de servicio con aireadores obstruidos", "Aireadores de office de planta con cal y suciedad. El protocolo de desincrustación no se cumple."),
        ("Temperatura de agua fría por encima de 25 °C", "Circuito de AFCH en planta bajo cubierta a {temp} °C. Favorece el crecimiento bacteriano."),
    ],
    "ALMACEN": [
        ("Productos químicos sin ficha de seguridad", "Estantería de limpieza con 4 referencias sin FDS en el punto de uso. El archivador de FDS está desactualizado."),
        ("Alimentos en contacto con el suelo", "Cajas de aceite y conservas paletizadas mal, con envases tocando el suelo del economato."),
        ("Falta de separación de alérgenos", "Harina y frutos secos almacenados junto a producto sin gluten sin señalética. Riesgo de contaminación cruzada."),
        ("Caducidad superada en especias", "Tres botes de especias con fecha rebasada en 2-6 meses. No hay control visual diario de caducidades."),
        ("Cámara de congelados con hielo en cortina", "Pérdida de frío evidente y hielo en el suelo. El parte de temperatura de anoche no se cubrió."),
        ("Productos de limpieza junto a alimentos", "Lejía y desincrustante en la misma estantería que servilletas y azúcar. Incumple separación química/alimento."),
        ("Iluminación insuficiente en pasillo de rack", "Luxómetro por debajo del mínimo en el fondo del almacén. Dificulta la lectura de etiquetas y FIFO."),
        ("Trampas de roedor sin control de capturas", "Tres estaciones sin ficha de la empresa de control de plagas en el último mes."),
        ("Etiquetado FIFO ilegible", "Cintas de fecha borrosas en lácteos. El personal no puede aplicar rotación con certeza."),
        ("Puerta de muelle sin cierre hermético", "Goma de estanqueidad rota: entrada de polvo y calor al almacén seco. Incidencia repetida no cerrada."),
    ],
}

COMMENTS = {
    "open": [
        "NC abierta durante la auditoría. Pendiente de plan de acción.",
        "Se informa al responsable de departamento en el closing meeting.",
        "Evidencia fotográfica adjunta en el informe de auditoría.",
        "Queda abierta a la espera de causa raíz y responsable.",
        "Se comunica al comité de calidad del hotel en el mismo día.",
    ],
    "progress": [
        "Se asigna a mantenimiento.",
        "Se asigna al responsable del departamento y se solicita plan de acción.",
        "Mantenimiento confirma visita para esta semana.",
        "En curso: pedido de material / recambio realizado.",
        "El director de hotel ha priorizado esta NC en el comité de calidad.",
        "Se abre orden de trabajo y se fija fecha de verificación.",
    ],
    "close_ok": [
        "Acción correctora verificada in situ. Se cierra la NC.",
        "Registro y evidencia fotográfica de la corrección. Cierre en plazo.",
        "Formación al equipo completada y procedimiento actualizado. Cierre.",
        "Verificado en seguimiento: la acción se sostiene. Cierre.",
    ],
    "close_late": [
        "Cierre fuera de plazo: la acción se retrasó por falta de recambio.",
        "Se cierra tras verificación tardía. Se eleva a dirección la reiteración.",
        "Acción ejecutada fuera de fecha objetivo. Queda como lección aprendida.",
        "Cierre tardío por carga de trabajo del departamento. Se documenta la desviación.",
    ],
    "reopen": [
        "Se reabre: la acción no se sostenía en la visita de seguimiento.",
        "Reapertura por recurrencia detectada en auditoría posterior.",
        "Se reabre: la evidencia de cierre no era suficiente.",
        "Reapertura acordada con dirección tras hallazgo equivalente en otra planta.",
    ],
}


def sql_str(value: str) -> str:
    return "'" + value.replace("'", "''") + "'"


def sql_ts(dt: datetime) -> str:
    return "'" + dt.strftime("%Y-%m-%d %H:%M:%S") + "'"


def sql_date(d: date) -> str:
    return "'" + d.isoformat() + "'"


def sql_null(value: datetime | None) -> str:
    return "NULL" if value is None else sql_ts(value)


def cap_at(dt: datetime) -> datetime:
    return dt if dt <= MAX_CHANGED_AT else MAX_CHANGED_AT


def work_time(dt: datetime) -> datetime:
    """Limita a horario laboral 08:00-19:00 y al tope de changed_at."""
    dt = cap_at(dt.replace(second=0, microsecond=0))
    if dt.hour < WORK_START_HOUR:
        dt = dt.replace(hour=WORK_START_HOUR, minute=0)
    elif dt.hour > WORK_END_HOUR or (dt.hour == WORK_END_HOUR and dt.minute > 0):
        dt = dt.replace(hour=WORK_END_HOUR, minute=0)
    return cap_at(dt)


def later_than(prev: datetime, candidate: datetime) -> datetime:
    """Siguiente instante laboral estrictamente posterior a prev."""
    dt = work_time(candidate)
    if dt > prev:
        return dt
    dt = work_time(prev + timedelta(minutes=15))
    if dt > prev:
        return dt
    next_morning = datetime(prev.year, prev.month, prev.day, WORK_START_HOUR, 0, 0) + timedelta(days=1)
    return work_time(next_morning)


def pick_work_clock(rng: random.Random) -> tuple[int, int]:
    hour = rng.randint(WORK_START_HOUR, WORK_END_HOUR)
    minute = 0 if hour == WORK_END_HOUR else rng.choice([0, 10, 15, 20, 30, 40, 45, 50])
    return hour, minute


def pick_descripcion(rng: random.Random, plantilla: str) -> str:
    variantes = [
        plantilla,
        "Se documenta en el acta de visita. " + plantilla,
        plantilla + " El departamento asume la acción correctora.",
    ]
    return rng.choice(variantes)


def usuario_de(nombre: str) -> str:
    return AUDITOR_USUARIO[nombre]


def pick_opened(rng: random.Random, audit_date: date) -> datetime:
    """La NC se abre el mismo día de la auditoría, con hora laboral."""
    hour, minute = pick_work_clock(rng)
    return work_time(datetime(audit_date.year, audit_date.month, audit_date.day, hour, minute, 0))


def main() -> None:
    rng = random.Random(SEED)

    audits: list[dict] = []
    start = REF_DATE - timedelta(days=365)
    hotel_ids = [h[0] for h in HOTELS]
    hotels_cycle = (hotel_ids * ((N_AUDITS + len(hotel_ids) - 1) // len(hotel_ids)))[:N_AUDITS]
    rng.shuffle(hotels_cycle)
    plantillas_cycle = (PLANTILLAS * ((N_AUDITS + len(PLANTILLAS) - 1) // len(PLANTILLAS)))[:N_AUDITS]
    rng.shuffle(plantillas_cycle)
    auditores_cycle = (AUDITORES * ((N_AUDITS + len(AUDITORES) - 1) // len(AUDITORES)))[:N_AUDITS]
    rng.shuffle(auditores_cycle)
    for i in range(N_AUDITS):
        audit_id = i + 1
        hotel_id = hotels_cycle[i]
        # Reparte de forma uniforme a lo largo del año, con un jitter de ±3 días.
        raw = start + timedelta(days=int(i * (365 / N_AUDITS)))
        jitter = rng.randint(-3, 3)
        fecha = raw + timedelta(days=jitter)
        if fecha > REF_DATE:
            fecha = REF_DATE
        if fecha < start:
            fecha = start
        plantilla = plantillas_cycle[i]
        auditor = auditores_cycle[i]
        puntuacion = rng.randint(58, 98)
        estado = "IN_REVIEW" if rng.random() < 0.12 else "COMPLETED"
        audits.append(
            {
                "id": audit_id,
                "hotel_id": hotel_id,
                "plantilla": plantilla,
                "fecha": fecha,
                "puntuacion": puntuacion,
                "auditor": auditor,
                "estado": estado,
            }
        )

    # 40 auditorías con 7 NC y 20 con 6 NC = 400.
    issues_per_audit = [7 if i < 40 else 6 for i in range(N_AUDITS)]
    assert sum(issues_per_audit) == N_ISSUES

    issues: list[dict] = []
    histories: list[dict] = []
    issue_id = 0
    history_id = 0

    for audit, n_iss in zip(audits, issues_per_audit):
        age_days = (REF_DATE - audit["fecha"]).days
        # Las auditorías antiguas tienen más NC cerradas.
        p_closed = min(0.88, 0.25 + age_days / 365 * 0.70)
        p_progress = 0.18

        for _ in range(n_iss):
            issue_id += 1
            section = rng.choice(PLANTILLA_SECCIONES[audit["plantilla"]])
            priority = rng.choices(
                PRIORITIES, weights=[14, 42, 30, 14], k=1
            )[0]
            title_t, desc_t = rng.choice(TITLES[section])
            desc = pick_descripcion(
                rng,
                desc_t.format(
                    temp=rng.choice([6, 7, 8, 11, 12, 27, 28, 46, 48]),
                    n=rng.randint(2, 6),
                    ppm=rng.choice(["0,12", "0,20", "0,31", "0,40"]),
                    ph=rng.choice(["6,4", "6,6", "8,2", "8,4"]),
                ),
            )
            responsable = rng.choice(RESPONSABLES[section])
            opened_at = pick_opened(rng, audit["fecha"])
            sla_days = {
                "CRITICAL": rng.randint(3, 7),
                "HIGH": rng.randint(7, 14),
                "MEDIUM": rng.randint(14, 28),
                "LOW": rng.randint(21, 45),
            }[priority]
            due = opened_at.date() + timedelta(days=sla_days)

            roll = rng.random()
            if roll < p_closed:
                status = "CLOSED"
            elif roll < p_closed + p_progress:
                status = "IN_PROGRESS"
            else:
                status = "OPEN"

            closed_at = None
            late = False
            reopened = False

            if status == "CLOSED":
                # 72 % a tiempo, 28 % tarde.
                late = rng.random() < 0.28
                if late:
                    close_day = due + timedelta(days=rng.randint(1, 18))
                else:
                    window = max(1, (due - opened_at.date()).days - 1)
                    close_day = opened_at.date() + timedelta(days=rng.randint(1, window))
                if close_day > MAX_CHANGED_AT.date():
                    close_day = MAX_CHANGED_AT.date()
                close_hour, close_minute = pick_work_clock(rng)
                closed_at = work_time(datetime(
                    close_day.year,
                    close_day.month,
                    close_day.day,
                    close_hour,
                    close_minute,
                    0,
                ))
                if closed_at <= opened_at:
                    # No se puede cerrar antes de abrir: queda abierta.
                    status = "IN_PROGRESS" if rng.random() < 0.5 else "OPEN"
                    closed_at = None
                    late = False
                    reopened = False
                else:
                    # Algunas NC se reabrieron y volvieron a cerrar.
                    reopened = (not late) and rng.random() < 0.08
            elif status in ("OPEN", "IN_PROGRESS"):
                # ~38 % de las abiertas están vencidas a fecha de referencia.
                want_overdue = rng.random() < 0.38
                if want_overdue:
                    if due >= REF_DATE:
                        due = REF_DATE - timedelta(days=rng.randint(1, 20))
                        if due <= opened_at.date():
                            due = opened_at.date() + timedelta(days=1)
                            if due >= REF_DATE:
                                due = REF_DATE - timedelta(days=1)
                else:
                    if due < REF_DATE:
                        due = REF_DATE + timedelta(days=rng.randint(2, 25))

            opened_at = work_time(opened_at)
            progress_at = later_than(
                opened_at,
                opened_at + timedelta(days=rng.randint(1, 4), hours=rng.randint(1, 5)),
            )

            first_close = None
            reopen_at = None
            back_progress = None
            if status == "CLOSED" and closed_at is not None and reopened:
                first_close = later_than(
                    progress_at,
                    opened_at + timedelta(days=max(2, sla_days // 3)),
                )
                reopen_at = later_than(
                    first_close,
                    first_close + timedelta(days=rng.randint(3, 10)),
                )
                back_progress = later_than(
                    reopen_at,
                    reopen_at + timedelta(hours=rng.randint(2, 8)),
                )
                if not (first_close < reopen_at < back_progress < closed_at):
                    reopened = False
                    first_close = reopen_at = back_progress = None

            if status == "CLOSED" and closed_at is not None and not reopened:
                if not (opened_at < progress_at < closed_at):
                    progress_at = later_than(opened_at, closed_at - timedelta(hours=4))
                if not (opened_at < progress_at < closed_at):
                    midpoint = opened_at + (closed_at - opened_at) / 2
                    progress_at = work_time(midpoint)
                if not (opened_at < progress_at < closed_at):
                    status = "IN_PROGRESS"
                    closed_at = None
                    late = False

            issues.append(
                {
                    "id": issue_id,
                    "audit_id": audit["id"],
                    "hotel_id": audit["hotel_id"],
                    "titulo": title_t,
                    "descripcion": desc,
                    "seccion": section,
                    "prioridad": priority,
                    "estado": status,
                    "responsable": responsable,
                    "opened_at": opened_at,
                    "due_date": due,
                    "closed_at": closed_at,
                }
            )

            def add_history(from_status, to_status, changed_at, comentario, who=None):
                nonlocal history_id
                history_id += 1
                histories.append(
                    {
                        "id": history_id,
                        "issue_id": issue_id,
                        "from_status": from_status,
                        "to_status": to_status,
                        "changed_by": who if who is not None else usuario_de(rng.choice(AUDITORES)),
                        "changed_at": work_time(changed_at),
                        "comentario": comentario,
                    }
                )

            add_history(None, "OPEN", opened_at, rng.choice(COMMENTS["open"]), usuario_de(audit["auditor"]))
            if status in ("IN_PROGRESS", "CLOSED"):
                add_history("OPEN", "IN_PROGRESS", progress_at, rng.choice(COMMENTS["progress"]))
            if status == "CLOSED" and closed_at is not None:
                close_comment = rng.choice(COMMENTS["close_late"] if late else COMMENTS["close_ok"])
                if reopened:
                    add_history("IN_PROGRESS", "CLOSED", first_close, rng.choice(COMMENTS["close_ok"]))
                    add_history("CLOSED", "OPEN", reopen_at, rng.choice(COMMENTS["reopen"]))
                    add_history("OPEN", "IN_PROGRESS", back_progress, rng.choice(COMMENTS["progress"]))
                    add_history("IN_PROGRESS", "CLOSED", closed_at, close_comment)
                else:
                    add_history("IN_PROGRESS", "CLOSED", closed_at, close_comment)

    for h in histories:
        h["changed_at"] = work_time(h["changed_at"])
        assert WORK_START_HOUR <= h["changed_at"].hour <= WORK_END_HOUR
        if h["changed_at"].hour == WORK_END_HOUR:
            assert h["changed_at"].minute == 0

    by_issue: dict[int, list[dict]] = {}
    for h in histories:
        by_issue.setdefault(h["issue_id"], []).append(h)
    for issue in issues:
        hs = sorted(by_issue[issue["id"]], key=lambda row: (row["changed_at"], row["id"]))
        prev = None
        for h in hs:
            if prev is None:
                assert h["from_status"] is None
            else:
                assert h["from_status"] == prev, (issue["id"], h, prev)
                assert h["changed_at"] > hs[hs.index(h) - 1]["changed_at"], issue["id"]
            prev = h["to_status"]
        assert prev == issue["estado"], issue["id"]
        if issue["estado"] == "CLOSED":
            last_close = [h for h in hs if h["to_status"] == "CLOSED"][-1]
            assert issue["closed_at"] == last_close["changed_at"], issue["id"]
        else:
            assert issue["closed_at"] is None

    assert len(issues) == N_ISSUES

    n_open = sum(1 for i in issues if i["estado"] == "OPEN")
    n_prog = sum(1 for i in issues if i["estado"] == "IN_PROGRESS")
    n_closed = sum(1 for i in issues if i["estado"] == "CLOSED")
    n_overdue = sum(
        1
        for i in issues
        if i["estado"] != "CLOSED" and i["due_date"] < REF_DATE
    )
    n_late = 0
    n_ontime = 0
    for i in issues:
        if i["estado"] == "CLOSED" and i["closed_at"] is not None:
            if i["closed_at"].date() > i["due_date"]:
                n_late += 1
            else:
                n_ontime += 1

    lines: list[str] = []
    lines.append("-- Generado por scripts/generate_seed.py — NO EDITAR A MANO")
    lines.append(f"-- seed={SEED}  ref_date={REF_DATE.isoformat()}")
    lines.append(
        f"-- hotels={N_HOTELS} audits={N_AUDITS} issues={N_ISSUES} history={len(histories)}"
    )
    lines.append(
        f"-- open={n_open} in_progress={n_prog} closed={n_closed} "
        f"overdue_open={n_overdue} closed_on_time={n_ontime} closed_late={n_late}"
    )
    lines.append("-- Datos 100 % ficticios. No corresponden a clientes reales.")
    lines.append("")
    lines.append("INSERT INTO hotel (id, nombre, ciudad, compania) VALUES")
    hotel_rows = [
        f"    ({hid}, {sql_str(n)}, {sql_str(c)}, {sql_str(co)})"
        for hid, n, c, co in HOTELS
    ]
    lines.append(",\n".join(hotel_rows) + ";")
    lines.append("")

    lines.append(
        "INSERT INTO audit (id, hotel_id, plantilla, fecha, puntuacion, auditor, estado) VALUES"
    )
    audit_rows = []
    for a in audits:
        audit_rows.append(
            "    ({id}, {hotel_id}, {plantilla}, {fecha}, {puntuacion}, {auditor}, {estado})".format(
                id=a["id"],
                hotel_id=a["hotel_id"],
                plantilla=sql_str(a["plantilla"]),
                fecha=sql_date(a["fecha"]),
                puntuacion=a["puntuacion"],
                auditor=sql_str(a["auditor"]),
                estado=sql_str(a["estado"]),
            )
        )
    lines.append(",\n".join(audit_rows) + ";")
    lines.append("")

    def chunked(items: list, size: int):
        for idx in range(0, len(items), size):
            yield items[idx : idx + size]

    for batch in chunked(issues, 50):
        lines.append(
            "INSERT INTO issue (id, audit_id, hotel_id, titulo, descripcion, seccion, "
            "prioridad, estado, responsable, opened_at, due_date, closed_at) VALUES"
        )
        rows = []
        for i in batch:
            rows.append(
                "    ({id}, {audit_id}, {hotel_id}, {titulo}, {descripcion}, {seccion}, "
                "{prioridad}, {estado}, {responsable}, {opened_at}, {due_date}, {closed_at})".format(
                    id=i["id"],
                    audit_id=i["audit_id"],
                    hotel_id=i["hotel_id"],
                    titulo=sql_str(i["titulo"]),
                    descripcion=sql_str(i["descripcion"]),
                    seccion=sql_str(i["seccion"]),
                    prioridad=sql_str(i["prioridad"]),
                    estado=sql_str(i["estado"]),
                    responsable=sql_str(i["responsable"]),
                    opened_at=sql_ts(i["opened_at"]),
                    due_date=sql_date(i["due_date"]),
                    closed_at=sql_null(i["closed_at"]),
                )
            )
        lines.append(",\n".join(rows) + ";")
        lines.append("")

    for batch in chunked(histories, 50):
        lines.append(
            "INSERT INTO issue_history (id, issue_id, from_status, to_status, "
            "changed_by, changed_at, comentario) VALUES"
        )
        rows = []
        for h in batch:
            from_s = "NULL" if h["from_status"] is None else sql_str(h["from_status"])
            rows.append(
                "    ({id}, {issue_id}, {from_status}, {to_status}, {changed_by}, "
                "{changed_at}, {comentario})".format(
                    id=h["id"],
                    issue_id=h["issue_id"],
                    from_status=from_s,
                    to_status=sql_str(h["to_status"]),
                    changed_by=sql_str(h["changed_by"]),
                    changed_at=sql_ts(h["changed_at"]),
                    comentario=sql_str(h["comentario"]),
                )
            )
        lines.append(",\n".join(rows) + ";")
        lines.append("")

    # Tras INSERT con id explícito, H2 (MODE=MySQL) y MySQL 8 actualizan AUTO_INCREMENT solos.
    lines.append("")

    OUT.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"Generado {OUT}")
    print(
        f"hoteles={N_HOTELS} auditorias={N_AUDITS} nc={N_ISSUES} historial={len(histories)}"
    )
    print(
        f"abiertas={n_open} en_curso={n_prog} cerradas={n_closed} "
        f"vencidas_abiertas={n_overdue} cerradas_a_tiempo={n_ontime} cerradas_tarde={n_late}"
    )


if __name__ == "__main__":
    main()

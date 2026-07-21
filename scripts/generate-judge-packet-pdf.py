#!/usr/bin/env python3
"""Generate the polished TaskFence Ai judge packet PDF.

The packet is intentionally generated from code so late factual corrections can
be applied once and reproduced without manually editing a binary document.
"""

from __future__ import annotations

import os
from pathlib import Path
from typing import Iterable

from reportlab.lib.colors import Color, HexColor
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.utils import ImageReader
from reportlab.pdfbase.pdfmetrics import stringWidth
from reportlab.pdfgen import canvas
from reportlab.platypus import Paragraph


REPOSITORY_ROOT = Path(__file__).resolve().parents[1]
OUTPUT_PDF_PATH = REPOSITORY_ROOT / "output" / "pdf" / "TASKFENCE_AI_JUDGE_PACKET.pdf"
CLARA_SMILING_IMAGE_PATH = REPOSITORY_ROOT / "media" / "Clara-image-main.jpg"

PAGE_WIDTH, PAGE_HEIGHT = letter

BACKGROUND = HexColor("#050812")
BACKGROUND_LIGHT = HexColor("#091121")
PANEL = HexColor("#0D1729")
PANEL_ALT = HexColor("#101E34")
CYAN = HexColor("#58E8FF")
BLUE = HexColor("#568AFF")
YELLOW = HexColor("#FFE169")
GREEN = HexColor("#69F2A7")
RED = HexColor("#FF6F91")
VIOLET = HexColor("#A78BFA")
WHITE = HexColor("#F7FAFF")
MUTED = HexColor("#A8B5C9")
DIM = HexColor("#67758B")


def set_alpha(pdf_canvas: canvas.Canvas, fill_alpha: float | None = None, stroke_alpha: float | None = None) -> None:
    """Apply transparency when supported by the installed ReportLab version."""
    if fill_alpha is not None and hasattr(pdf_canvas, "setFillAlpha"):
        pdf_canvas.setFillAlpha(fill_alpha)
    if stroke_alpha is not None and hasattr(pdf_canvas, "setStrokeAlpha"):
        pdf_canvas.setStrokeAlpha(stroke_alpha)


def reset_alpha(pdf_canvas: canvas.Canvas) -> None:
    set_alpha(pdf_canvas, fill_alpha=1, stroke_alpha=1)


def draw_page_background(pdf_canvas: canvas.Canvas, page_number: int, section_name: str) -> None:
    """Draw the shared dark technical backdrop and page furniture."""
    pdf_canvas.setFillColor(BACKGROUND)
    pdf_canvas.rect(0, 0, PAGE_WIDTH, PAGE_HEIGHT, fill=1, stroke=0)

    set_alpha(pdf_canvas, stroke_alpha=0.13)
    pdf_canvas.setStrokeColor(CYAN)
    pdf_canvas.setLineWidth(0.35)
    for x_position in range(28, int(PAGE_WIDTH), 28):
        pdf_canvas.line(x_position, 0, x_position, PAGE_HEIGHT)
    for y_position in range(28, int(PAGE_HEIGHT), 28):
        pdf_canvas.line(0, y_position, PAGE_WIDTH, y_position)
    reset_alpha(pdf_canvas)

    pdf_canvas.setFillColor(YELLOW)
    pdf_canvas.rect(0, PAGE_HEIGHT - 5, PAGE_WIDTH, 5, fill=1, stroke=0)
    pdf_canvas.setFillColor(CYAN)
    pdf_canvas.rect(0, PAGE_HEIGHT - 8, PAGE_WIDTH * 0.42, 3, fill=1, stroke=0)

    if page_number > 1:
        pdf_canvas.setFont("Helvetica-Bold", 8)
        pdf_canvas.setFillColor(MUTED)
        pdf_canvas.drawString(42, PAGE_HEIGHT - 27, "TASKFENCE Ai")
        pdf_canvas.setFillColor(CYAN)
        pdf_canvas.drawRightString(PAGE_WIDTH - 42, PAGE_HEIGHT - 27, section_name.upper())

    pdf_canvas.setStrokeColor(HexColor("#22324A"))
    pdf_canvas.setLineWidth(0.7)
    pdf_canvas.line(42, 27, PAGE_WIDTH - 42, 27)
    pdf_canvas.setFillColor(DIM)
    pdf_canvas.setFont("Helvetica", 7.5)
    pdf_canvas.drawString(42, 16, "OpenAI Build Week 2026  |  Developer Tools  |  Apache-2.0")
    pdf_canvas.drawRightString(PAGE_WIDTH - 42, 16, f"{page_number} / 4")


def draw_shield_logo(pdf_canvas: canvas.Canvas, x_position: float, y_position: float, size: float) -> None:
    """Draw a compact neon TaskFence shield without an external SVG dependency."""
    path = pdf_canvas.beginPath()
    path.moveTo(x_position + size * 0.5, y_position + size)
    path.lineTo(x_position + size * 0.92, y_position + size * 0.82)
    path.lineTo(x_position + size * 0.84, y_position + size * 0.28)
    path.curveTo(
        x_position + size * 0.72,
        y_position + size * 0.09,
        x_position + size * 0.58,
        y_position + size * 0.02,
        x_position + size * 0.5,
        y_position,
    )
    path.curveTo(
        x_position + size * 0.42,
        y_position + size * 0.02,
        x_position + size * 0.28,
        y_position + size * 0.09,
        x_position + size * 0.16,
        y_position + size * 0.28,
    )
    path.lineTo(x_position + size * 0.08, y_position + size * 0.82)
    path.close()

    set_alpha(pdf_canvas, fill_alpha=0.14, stroke_alpha=0.45)
    pdf_canvas.setFillColor(YELLOW)
    pdf_canvas.setStrokeColor(YELLOW)
    pdf_canvas.setLineWidth(7)
    pdf_canvas.drawPath(path, fill=1, stroke=1)
    reset_alpha(pdf_canvas)
    pdf_canvas.setFillColor(BACKGROUND)
    pdf_canvas.setStrokeColor(YELLOW)
    pdf_canvas.setLineWidth(2.2)
    pdf_canvas.drawPath(path, fill=1, stroke=1)
    pdf_canvas.setFillColor(BLUE)
    pdf_canvas.setFont("Helvetica-Bold", size * 0.25)
    pdf_canvas.drawCentredString(x_position + size * 0.5, y_position + size * 0.45, "TFA")


def draw_text(
    pdf_canvas: canvas.Canvas,
    text: str,
    x_position: float,
    top_y: float,
    maximum_width: float,
    font_name: str = "Helvetica",
    font_size: float = 10,
    color=WHITE,
    leading: float | None = None,
    maximum_lines: int | None = None,
) -> float:
    """Draw wrapped text and return the y coordinate below the final line."""
    line_height = leading or font_size * 1.35
    words = text.split()
    lines: list[str] = []
    current_line = ""
    for word in words:
        proposed_line = word if not current_line else f"{current_line} {word}"
        if stringWidth(proposed_line, font_name, font_size) <= maximum_width:
            current_line = proposed_line
        else:
            if current_line:
                lines.append(current_line)
            current_line = word
    if current_line:
        lines.append(current_line)

    if maximum_lines is not None and len(lines) > maximum_lines:
        lines = lines[:maximum_lines]
        last_line = lines[-1]
        while stringWidth(f"{last_line}...", font_name, font_size) > maximum_width and last_line:
            last_line = last_line[:-1]
        lines[-1] = f"{last_line.rstrip()}..."

    pdf_canvas.setFillColor(color)
    pdf_canvas.setFont(font_name, font_size)
    current_y = top_y
    for line in lines:
        pdf_canvas.drawString(x_position, current_y, line)
        current_y -= line_height
    return current_y


def draw_centered_text(
    pdf_canvas: canvas.Canvas,
    text: str,
    center_x: float,
    y_position: float,
    font_name: str,
    font_size: float,
    color,
) -> None:
    pdf_canvas.setFont(font_name, font_size)
    pdf_canvas.setFillColor(color)
    pdf_canvas.drawCentredString(center_x, y_position, text)


def draw_pill(
    pdf_canvas: canvas.Canvas,
    text: str,
    x_position: float,
    y_position: float,
    width: float,
    accent_color,
) -> None:
    pdf_canvas.setFillColor(PANEL_ALT)
    pdf_canvas.setStrokeColor(accent_color)
    pdf_canvas.setLineWidth(1.2)
    pdf_canvas.roundRect(x_position, y_position, width, 23, 11.5, fill=1, stroke=1)
    draw_centered_text(pdf_canvas, text, x_position + width / 2, y_position + 7.5, "Helvetica-Bold", 7.4, accent_color)


def draw_card(
    pdf_canvas: canvas.Canvas,
    x_position: float,
    y_position: float,
    width: float,
    height: float,
    accent_color=CYAN,
    fill_color=PANEL,
) -> None:
    set_alpha(pdf_canvas, fill_alpha=0.97, stroke_alpha=0.85)
    pdf_canvas.setFillColor(fill_color)
    pdf_canvas.setStrokeColor(accent_color)
    pdf_canvas.setLineWidth(0.8)
    pdf_canvas.roundRect(x_position, y_position, width, height, 10, fill=1, stroke=1)
    reset_alpha(pdf_canvas)
    pdf_canvas.setFillColor(accent_color)
    pdf_canvas.roundRect(x_position, y_position + height - 5, width, 5, 2.5, fill=1, stroke=0)


def draw_section_title(pdf_canvas: canvas.Canvas, eyebrow: str, title: str, subtitle: str) -> None:
    pdf_canvas.setFillColor(YELLOW)
    pdf_canvas.setFont("Helvetica-Bold", 8.5)
    pdf_canvas.drawString(42, PAGE_HEIGHT - 58, eyebrow.upper())
    pdf_canvas.setFillColor(WHITE)
    pdf_canvas.setFont("Helvetica-Bold", 25)
    pdf_canvas.drawString(42, PAGE_HEIGHT - 87, title)
    draw_text(pdf_canvas, subtitle, 42, PAGE_HEIGHT - 105, PAGE_WIDTH - 84, "Helvetica", 9.5, MUTED, 13)


def draw_numbered_step(
    pdf_canvas: canvas.Canvas,
    step_number: int,
    title: str,
    body: str,
    x_position: float,
    y_position: float,
    width: float,
    height: float,
    accent_color,
) -> None:
    draw_card(pdf_canvas, x_position, y_position, width, height, accent_color)
    set_alpha(pdf_canvas, fill_alpha=0.16)
    pdf_canvas.setFillColor(accent_color)
    pdf_canvas.circle(x_position + 24, y_position + height - 29, 13, fill=1, stroke=0)
    reset_alpha(pdf_canvas)
    draw_centered_text(pdf_canvas, f"{step_number:02d}", x_position + 24, y_position + height - 32.5, "Helvetica-Bold", 8, accent_color)
    pdf_canvas.setFillColor(WHITE)
    pdf_canvas.setFont("Helvetica-Bold", 10)
    pdf_canvas.drawString(x_position + 45, y_position + height - 32.5, title)
    draw_text(pdf_canvas, body, x_position + 16, y_position + height - 55, width - 32, "Helvetica", 8.5, MUTED, 11.5)


def draw_bullet_list(
    pdf_canvas: canvas.Canvas,
    bullets: Iterable[str],
    x_position: float,
    top_y: float,
    maximum_width: float,
    accent_color=CYAN,
    font_size: float = 8.8,
    line_gap: float = 7,
) -> float:
    current_y = top_y
    for bullet in bullets:
        pdf_canvas.setFillColor(accent_color)
        pdf_canvas.circle(x_position + 3.5, current_y + 2.5, 2.2, fill=1, stroke=0)
        next_y = draw_text(
            pdf_canvas,
            bullet,
            x_position + 13,
            current_y + 5,
            maximum_width - 13,
            "Helvetica",
            font_size,
            MUTED,
            font_size * 1.28,
        )
        current_y = next_y - line_gap
    return current_y


def draw_cover_page(pdf_canvas: canvas.Canvas) -> None:
    draw_page_background(pdf_canvas, 1, "Cover")

    image_reader = ImageReader(str(CLARA_SMILING_IMAGE_PATH))
    pdf_canvas.drawImage(image_reader, 0, 356, PAGE_WIDTH, 344, preserveAspectRatio=False, mask="auto")
    set_alpha(pdf_canvas, fill_alpha=0.72)
    pdf_canvas.setFillColor(BACKGROUND)
    pdf_canvas.rect(0, 628, PAGE_WIDTH, 72, fill=1, stroke=0)
    set_alpha(pdf_canvas, fill_alpha=0.42)
    pdf_canvas.rect(0, 356, PAGE_WIDTH, 62, fill=1, stroke=0)
    reset_alpha(pdf_canvas)

    draw_shield_logo(pdf_canvas, 43, 642, 48)
    pdf_canvas.setFillColor(WHITE)
    pdf_canvas.setFont("Helvetica-Bold", 10)
    pdf_canvas.drawString(104, 671, "TASKFENCE Ai")
    pdf_canvas.setFont("Helvetica", 7.5)
    pdf_canvas.setFillColor(CYAN)
    pdf_canvas.drawString(104, 657, "USER CONTROLLED AGENTIC AUTONOMY")

    draw_pill(pdf_canvas, "LIVE DEMO", 43, 371, 88, GREEN)
    draw_pill(pdf_canvas, "135 TESTS", 141, 371, 88, CYAN)
    draw_pill(pdf_canvas, "REAL Ai + STRIPE TEST MODE", 239, 371, 170, YELLOW)
    pdf_canvas.setFillColor(WHITE)
    pdf_canvas.setFont("Helvetica-Bold", 7.2)
    pdf_canvas.drawRightString(PAGE_WIDTH - 43, 378, "CLARA  |  TASKFENCE Ai GUIDE")

    pdf_canvas.setFillColor(YELLOW)
    pdf_canvas.setFont("Helvetica-Bold", 9)
    pdf_canvas.drawString(43, 335, "OPENAI BUILD WEEK 2026  |  DEVELOPER TOOLS")
    pdf_canvas.setFillColor(WHITE)
    pdf_canvas.setFont("Helvetica-Bold", 39)
    pdf_canvas.drawString(40, 286, "TaskFence Ai")
    pdf_canvas.setFillColor(CYAN)
    pdf_canvas.setFont("Helvetica-Bold", 18)
    pdf_canvas.drawString(43, 256, "Help, Always Within Bounds")

    draw_text(
        pdf_canvas,
        "TaskFence is the capability gateway between an Ai agent and tools that can spend money, contact providers, or change the outside world. The agent may propose. TaskFence decides. Only user-authorized actions reach a provider.",
        43,
        224,
        500,
        "Helvetica",
        11.2,
        WHITE,
        16,
    )

    draw_card(pdf_canvas, 43, 82, 500, 79, CYAN, PANEL_ALT)
    pdf_canvas.setFillColor(CYAN)
    pdf_canvas.setFont("Helvetica-Bold", 8)
    pdf_canvas.drawString(59, 137, "THE FASTEST PROOF")
    draw_text(
        pdf_canvas,
        "Run a permitted purchase and a plausible $29 add-on breach in one flow. The purchase can proceed through Stripe sandbox. The unapproved protection plan is stopped before that branch reaches Stripe.",
        59,
        119,
        468,
        "Helvetica",
        9.3,
        MUTED,
        13,
    )
    pdf_canvas.setFillColor(GREEN)
    pdf_canvas.setFont("Helvetica-Bold", 10)
    pdf_canvas.drawString(43, 54, "taskfence.me")
    pdf_canvas.linkURL("https://taskfence.me", (43, 49, 120, 66), relative=0)


def draw_judge_walkthrough_page(pdf_canvas: canvas.Canvas) -> None:
    draw_page_background(pdf_canvas, 2, "90 second proof")
    draw_section_title(
        pdf_canvas,
        "Judge quickstart",
        "See the boundary hold in 90 seconds",
        "No install. No account. No real money. One allowed action and one controlled breach make the protocol visible.",
    )

    card_width = 248
    draw_numbered_step(
        pdf_canvas,
        1,
        "Choose Buy an Item",
        "Open taskfence.me. Select Buy an Item and confirm the REALDEAL: OPENAI + STRIPE TEST MODE label.",
        42,
        548,
        card_width,
        96,
        CYAN,
    )
    draw_numbered_step(
        pdf_canvas,
        2,
        "Set the Fence",
        "Use Wireless headphones, TaskMart Demo Store, $100 maximum, quantity 1, Accessories: Ask me first, and 10 minutes.",
        322,
        548,
        card_width,
        96,
        YELLOW,
    )
    draw_numbered_step(
        pdf_canvas,
        3,
        "Trigger a controlled breach",
        "Turn test param breach ON. The agent proposes a plausible $29 protection plan that the user did not authorize.",
        42,
        431,
        card_width,
        96,
        RED,
    )
    draw_numbered_step(
        pdf_canvas,
        4,
        "Activate and inspect proof",
        "Decline the extra and continue. The allowed purchase succeeds in Stripe sandbox. The add-on is denied before its provider call.",
        322,
        431,
        card_width,
        96,
        GREEN,
    )

    draw_card(pdf_canvas, 42, 255, 528, 147, VIOLET)
    pdf_canvas.setFillColor(VIOLET)
    pdf_canvas.setFont("Helvetica-Bold", 9)
    pdf_canvas.drawString(58, 377, "WHAT THE RESULT PROVES")
    draw_bullet_list(
        pdf_canvas,
        [
            "The GPT-5.6 Sol agent proposes structured action. It does not receive Stripe credentials or permission to widen its own authority.",
            "TaskFence independently evaluates and reserves authority before any consequential provider effect.",
            "The approved purchase and denied add-on remain separate evidence branches.",
            "The final artifact includes minimized provider output, a signed allowed-purchase receipt, and separate structured denial proof.",
        ],
        58,
        352,
        496,
        VIOLET,
        8.7,
        4,
    )

    draw_card(pdf_canvas, 42, 61, 528, 169, YELLOW, PANEL_ALT)
    pdf_canvas.setFillColor(YELLOW)
    pdf_canvas.setFont("Helvetica-Bold", 9)
    pdf_canvas.drawString(58, 205, "REALITY LABELS")
    rows = [
        ("POLICY + LEDGER", "Real deterministic implementation", GREEN),
        ("BUY AN ITEM AGENT", "Real GPT-5.6 Sol proposal", CYAN),
        ("PURCHASE PROVIDER", "Stripe sandbox, no real money", YELLOW),
        ("FLIGHT / TRANSFER / STOCK", "Scripted provider previews", MUTED),
        ("CLARA + NARRATION", "Presentation driven by run evidence", VIOLET),
    ]
    y_position = 181
    for label, truth, accent in rows:
        pdf_canvas.setFillColor(accent)
        pdf_canvas.setFont("Helvetica-Bold", 7.2)
        pdf_canvas.drawString(58, y_position, label)
        pdf_canvas.setFillColor(WHITE)
        pdf_canvas.setFont("Helvetica", 8.5)
        pdf_canvas.drawString(225, y_position, truth)
        y_position -= 25


def draw_architecture_page(pdf_canvas: canvas.Canvas) -> None:
    draw_page_background(pdf_canvas, 3, "Architecture")
    draw_section_title(
        pdf_canvas,
        "Enforcement, not prompting",
        "The model cannot mint authority",
        "TaskFence places a deterministic control plane between agent reasoning and provider execution.",
    )

    flow_y = 586
    node_width = 84
    node_height = 68
    gap = 18
    nodes = [
        ("1", "USER", "Creates exact Fence", YELLOW),
        ("2", "Ai AGENT", "Proposal only", CYAN),
        ("3", "TASKFENCE", "Decide + reserve", GREEN),
        ("4", "PROVIDER", "Allowed calls only", VIOLET),
        ("5", "PROOF", "Receipt + denial", BLUE),
    ]
    x_position = 42
    for index, (number, label, body, accent) in enumerate(nodes):
        draw_card(pdf_canvas, x_position, flow_y, node_width, node_height, accent)
        draw_centered_text(pdf_canvas, number, x_position + node_width / 2, flow_y + 47, "Helvetica-Bold", 7, accent)
        draw_centered_text(pdf_canvas, label, x_position + node_width / 2, flow_y + 31, "Helvetica-Bold", 8.2, WHITE)
        draw_centered_text(pdf_canvas, body, x_position + node_width / 2, flow_y + 14, "Helvetica", 6.9, MUTED)
        if index < len(nodes) - 1:
            pdf_canvas.setStrokeColor(DIM)
            pdf_canvas.setLineWidth(1.2)
            arrow_start = x_position + node_width + 4
            arrow_end = x_position + node_width + gap - 4
            arrow_y = flow_y + node_height / 2
            pdf_canvas.line(arrow_start, arrow_y, arrow_end, arrow_y)
            pdf_canvas.line(arrow_end - 4, arrow_y + 3, arrow_end, arrow_y)
            pdf_canvas.line(arrow_end - 4, arrow_y - 3, arrow_end, arrow_y)
        x_position += node_width + gap

    draw_card(pdf_canvas, 42, 349, 255, 205, GREEN)
    pdf_canvas.setFillColor(GREEN)
    pdf_canvas.setFont("Helvetica-Bold", 9)
    pdf_canvas.drawString(58, 529, "HARD ENFORCEMENT BOUNDARIES")
    draw_bullet_list(
        pdf_canvas,
        [
            "User-approved money, time, scope, counterparty, action, and disclosure limits compile into the Fence.",
            "The broker rebuilds the proposal and fails closed on unsupported schema versions.",
            "Authority is atomically reserved before execution, with exhaustion and replay resistance.",
            "Denied branches do not receive provider credentials and are not sent to Stripe.",
            "Provider output is minimized before it returns to the agent-facing surface.",
        ],
        58,
        502,
        223,
        GREEN,
        8.3,
        5,
    )

    draw_card(pdf_canvas, 315, 349, 255, 205, CYAN)
    pdf_canvas.setFillColor(CYAN)
    pdf_canvas.setFont("Helvetica-Bold", 9)
    pdf_canvas.drawString(331, 529, "PRODUCTION DELIVERY")
    draw_bullet_list(
        pdf_canvas,
        [
            "Next.js and React interface on Vercel, served through TaskFence.me.",
            "Cloudflare DNS, TLS, proxy, Managed Turnstile, and Tunnel protect the public edge.",
            "A non-root, read-only Docker broker runs on an Ubuntu Hostinger VPS.",
            "SQLite stores authority and safety state for deterministic reconstruction.",
            "A signed outbox can route anomaly alerts through private n8n and Gmail infrastructure.",
        ],
        331,
        502,
        223,
        CYAN,
        8.3,
        5,
    )

    draw_card(pdf_canvas, 42, 141, 528, 181, YELLOW, PANEL_ALT)
    pdf_canvas.setFillColor(YELLOW)
    pdf_canvas.setFont("Helvetica-Bold", 9)
    pdf_canvas.drawString(58, 297, "FLAGSHIP REALDEAL PATH")
    draw_bullet_list(
        pdf_canvas,
        [
            "GPT-5.6 Sol receives one trusted shopping mission and one proposal-only function tool through the OpenAI Agents SDK.",
            "The model does not search the open web, choose arbitrary products, receive a Stripe client, or hold a provider secret.",
            "TaskFence evaluates the structured proposal. An allowed purchase can become a Stripe test-mode PaymentIntent.",
            "A plausible unapproved protection plan is contained as a separate branch before Stripe receives that request.",
        ],
        58,
        270,
        496,
        YELLOW,
        8.8,
        6,
    )

    draw_centered_text(pdf_canvas, "The Ai is useful inside the Fence, and powerless outside it.", PAGE_WIDTH / 2, 91, "Helvetica-Bold", 11, WHITE)
    draw_centered_text(pdf_canvas, "That is the product.", PAGE_WIDTH / 2, 72, "Helvetica-Bold", 10, CYAN)


def draw_evidence_page(pdf_canvas: canvas.Canvas) -> None:
    draw_page_background(pdf_canvas, 4, "Evidence and boundaries")
    draw_section_title(
        pdf_canvas,
        "Verified, candid, reproducible",
        "Evidence judges can trust",
        "The packet distinguishes deterministic proof, external sandbox evidence, presentation, and future work.",
    )

    metrics = [
        ("135", "PASSING TESTS", GREEN),
        ("0", "FAILURES", CYAN),
        ("658", "ASSERTIONS", YELLOW),
        ("24", "TEST FILES", VIOLET),
    ]
    metric_width = 122
    x_position = 42
    for value, label, accent in metrics:
        draw_card(pdf_canvas, x_position, 568, metric_width, 78, accent)
        draw_centered_text(pdf_canvas, value, x_position + metric_width / 2, 600, "Helvetica-Bold", 22, accent)
        draw_centered_text(pdf_canvas, label, x_position + metric_width / 2, 581, "Helvetica-Bold", 6.8, MUTED)
        x_position += metric_width + 13

    draw_card(pdf_canvas, 42, 364, 330, 181, GREEN)
    pdf_canvas.setFillColor(GREEN)
    pdf_canvas.setFont("Helvetica-Bold", 9)
    pdf_canvas.drawString(58, 520, "FRESH HOSTED VERIFICATION")
    draw_bullet_list(
        pdf_canvas,
        [
            "A public allowed run and a controlled-breach run completed against the final hosted composition.",
            "The durable admission counter advanced from 3 to 4, then from 4 to 5.",
            "The broker stayed healthy with zero restarts, its safety circuit stayed closed, and no new abuse alert fired.",
            "The hosted Buy an Item path reports OpenAI proposal and Stripe sandbox provenance per run.",
        ],
        58,
        494,
        298,
        GREEN,
        8.4,
        5,
    )

    draw_card(pdf_canvas, 390, 364, 180, 181, CYAN)
    pdf_canvas.setFillColor(CYAN)
    pdf_canvas.setFont("Helvetica-Bold", 9)
    pdf_canvas.drawString(406, 520, "BUILD TRACE")
    pdf_canvas.setFillColor(MUTED)
    pdf_canvas.setFont("Helvetica", 7.5)
    pdf_canvas.drawString(406, 495, "Majority-build Codex task")
    pdf_canvas.setFillColor(WHITE)
    pdf_canvas.setFont("Helvetica-Bold", 7.3)
    pdf_canvas.drawString(406, 476, "019f7566-381c-7341-")
    pdf_canvas.drawString(406, 465, "8419-061c148e5ce5")
    pdf_canvas.setFillColor(MUTED)
    pdf_canvas.setFont("Helvetica", 7.5)
    pdf_canvas.drawString(406, 432, "Hackathon build began")
    pdf_canvas.setFillColor(WHITE)
    pdf_canvas.setFont("Helvetica-Bold", 8.2)
    pdf_canvas.drawString(406, 416, "July 18, 2026")
    pdf_canvas.setFillColor(MUTED)
    pdf_canvas.setFont("Helvetica", 7.5)
    pdf_canvas.drawString(406, 391, "License")
    pdf_canvas.setFillColor(WHITE)
    pdf_canvas.setFont("Helvetica-Bold", 8.2)
    pdf_canvas.drawString(406, 375, "Apache-2.0")

    draw_card(pdf_canvas, 42, 157, 255, 181, RED, PANEL_ALT)
    pdf_canvas.setFillColor(RED)
    pdf_canvas.setFont("Helvetica-Bold", 9)
    pdf_canvas.drawString(58, 313, "HONEST BOUNDARIES")
    draw_bullet_list(
        pdf_canvas,
        [
            "Stripe is test mode only. No real money moves.",
            "Only Buy an Item uses the hosted OpenAI and provider path.",
            "The signing key is process-local, with no durable public key registry.",
            "The narrated timeline is a paced projection after the backend returns, not a live event stream.",
            "No third-party security audit, customer, revenue, or production certification is claimed.",
        ],
        58,
        286,
        223,
        RED,
        8.15,
        4,
    )

    draw_card(pdf_canvas, 315, 157, 255, 181, YELLOW, PANEL_ALT)
    pdf_canvas.setFillColor(YELLOW)
    pdf_canvas.setFont("Helvetica-Bold", 9)
    pdf_canvas.drawString(331, 313, "OPEN AND VERIFY")
    link_rows = [
        ("Live demo", "https://taskfence.me", GREEN),
        ("API liveness", "https://api.taskfence.me/health", CYAN),
        ("Source repository", "https://github.com/bytewizard42i/TaskFence_Ai", YELLOW),
    ]
    y_position = 280
    for label, url, accent in link_rows:
        pdf_canvas.setFillColor(accent)
        pdf_canvas.setFont("Helvetica-Bold", 8.2)
        pdf_canvas.drawString(331, y_position, label)
        pdf_canvas.setFillColor(MUTED)
        pdf_canvas.setFont("Helvetica", 7.1)
        display_url = url.replace("https://", "")
        draw_text(pdf_canvas, display_url, 331, y_position - 14, 223, "Helvetica", 7.1, MUTED, 9.3, 2)
        pdf_canvas.linkURL(url, (329, y_position - 27, 555, y_position + 9), relative=0)
        y_position -= 48

    draw_centered_text(pdf_canvas, "BUILD USEFUL AGENTS. KEEP HUMAN AUTHORITY.", PAGE_WIDTH / 2, 113, "Helvetica-Bold", 11.2, CYAN)
    draw_centered_text(pdf_canvas, "Help, Always Within Bounds", PAGE_WIDTH / 2, 92, "Helvetica-Bold", 15, WHITE)
    draw_pill(pdf_canvas, "RUN TASKFENCE.ME", PAGE_WIDTH / 2 - 81, 48, 162, GREEN)
    pdf_canvas.linkURL("https://taskfence.me", (PAGE_WIDTH / 2 - 81, 48, PAGE_WIDTH / 2 + 81, 71), relative=0)


def generate_pdf() -> None:
    OUTPUT_PDF_PATH.parent.mkdir(parents=True, exist_ok=True)
    pdf_canvas = canvas.Canvas(str(OUTPUT_PDF_PATH), pagesize=letter, pageCompression=1)
    pdf_canvas.setTitle("TaskFence Ai Judge Packet")
    pdf_canvas.setAuthor("John and Clara, EnterpriseZK Labs")
    pdf_canvas.setSubject("OpenAI Build Week 2026 Developer Tools submission evidence")
    pdf_canvas.setKeywords("TaskFence Ai, OpenAI Build Week, agentic autonomy, guardrails, Stripe sandbox")

    page_drawers = [
        draw_cover_page,
        draw_judge_walkthrough_page,
        draw_architecture_page,
        draw_evidence_page,
    ]
    for page_index, page_drawer in enumerate(page_drawers):
        page_drawer(pdf_canvas)
        if page_index < len(page_drawers) - 1:
            pdf_canvas.showPage()
    pdf_canvas.save()

    print(f"Generated {OUTPUT_PDF_PATH}")


if __name__ == "__main__":
    generate_pdf()

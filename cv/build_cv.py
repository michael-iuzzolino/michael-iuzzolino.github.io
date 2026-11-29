#!/usr/bin/env python3
"""Build the CV PDF from cv.html so the web page and the PDF never drift apart.

    python3 cv/build_cv.py          # writes cv/cv.tex and CV_new/CV.pdf

cv.html is the single source of truth. This script reads its sections, writes
cv/cv.tex for the Awesome-CV template (cv/awesome-cv.cls, pinned to the last
release that compiles under XeTeX), and renders it with Tectonic
(`brew install tectonic`). Edit cv.html, then re-run this.
"""
import html
import os
import re
import shutil
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CV_DIR = os.path.join(ROOT, "cv")
SRC = open(os.path.join(ROOT, "cv.html"), encoding="utf-8").read()

# ---------------------------------------------------------------- HTML -> LaTeX
_ESC = {"\\": r"\textbackslash{}", "&": r"\&", "%": r"\%", "$": r"\$", "#": r"\#",
        "_": r"\_", "{": r"\{", "}": r"\}", "~": r"\textasciitilde{}", "^": r"\textasciicircum{}"}


def esc(text):
    return "".join(_ESC.get(c, c) for c in text)


def tex(fragment):
    """Inline HTML (em, strong, a, sup) to LaTeX, with entities decoded and text escaped."""
    out, pos = [], 0
    for m in re.finditer(r"<(/?)(\w+)([^>]*)>", fragment):
        out.append(esc(html.unescape(fragment[pos:m.start()])))
        closing, tag, attrs = m.group(1), m.group(2).lower(), m.group(3)
        if tag == "em":
            out.append("}" if closing else r"\textit{")
        elif tag == "strong":
            out.append("}" if closing else r"\textbf{")
        elif tag == "sup":
            out.append("}" if closing else r"\textsuperscript{")
        elif tag == "a":
            href = re.search(r'href="([^"]+)"', attrs)
            if closing:
                out.append("}")
            else:
                url = html.unescape(href.group(1)) if href else ""
                out.append(r"\href{" + url.replace("%", r"\%").replace("#", r"\#") + "}{")
        pos = m.end()
    out.append(esc(html.unescape(fragment[pos:])))
    s = "".join(out)
    s = re.sub(r"\s+", " ", s).strip()
    return s.replace("–", "--").replace("—", "---")


def strip(fragment):
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", fragment))).strip()


def section(sec_id):
    m = re.search(r'<section class="section" id="%s">(.*?)</section>' % sec_id, SRC, re.S)
    if not m:
        sys.exit(f"cv.html has no section #{sec_id}")
    return m.group(1)


def entries(block):
    """Split a section into its top-level cv-entry blocks."""
    parts = re.split(r'<div class="cv-entry[^"]*">', block)[1:]
    return parts


def first(pattern, text, default=""):
    m = re.search(pattern, text, re.S)
    return m.group(1) if m else default


# ---------------------------------------------------------------- sections
def header():
    title = strip(first(r'<div class="page-hero-content">.*?<p>(.*?)</p>', SRC, "Founding Head of AI"))
    return title


def interests():
    return tex(first(r'<div class="cv-interests[^"]*">(.*?)</div>', section("cv-interests")))


def timeline(sec_id):
    rows = []
    for e in entries(section(sec_id)):
        org = tex(first(r"<h3>(.*?)</h3>", e))
        role = tex(first(r'<span class="cv-role">(.*?)</span>', e))
        date = tex(first(r'<span class="cv-date">(.*?)</span>', e))
        loc = tex(first(r'<span class="cv-location">(.*?)</span>', e))
        items = [tex(li) for li in re.findall(r"<li>(.*?)</li>", e, re.S)]
        rows.append((role, org, loc, date, items))
    return rows


def skills():
    rows = []
    for e in entries(section("cv-skills")):
        name = tex(first(r"<h3>(.*?)</h3>", e))
        tags = [tex(t) for t in re.findall(r'<span class="skill-tag">(.*?)</span>', e, re.S)]
        rows.append((name, ", ".join(tags)))
    return rows


def pubs(sec_id):
    groups = []
    for e in entries(section(sec_id)):
        name = strip(first(r"<h3>(.*?)</h3>", e))
        items = []
        for p in re.findall(r'<div class="cv-pub">(.*?)</div>\s*</div>|<div class="cv-pub">(.*?)\n\s*</div>\n', e, re.S):
            pass
        for blk in re.split(r'<div class="cv-pub">', e)[1:]:
            venue = tex(first(r'<span class="venue">(.*?)</span>', blk))
            title_html = first(r'<div class="pub-title">(.*?)</div>', blk)
            note = strip(first(r"<em[^>]*>(.*?)</em>\s*$", title_html.strip()))
            if note:
                title_html = re.sub(r"\s*<em[^>]*>[^<]*</em>\s*$", "", title_html.strip())
            authors = tex(first(r'<div class="pub-authors">(.*?)</div>', blk))
            items.append((tex(title_html), authors, venue, esc(note)))
        groups.append((name, items))
    return groups


def awards():
    rows = []
    for a in re.split(r'<div class="cv-award">', section("cv-awards"))[1:]:
        name = tex(first(r'<span class="award-name">(.*?)</span>', a))
        detail = tex(first(r'<span class="award-detail">(.*?)</span>', a)).lstrip("-").strip()
        year = tex(first(r'<span class="award-year">(.*?)</span>', a))
        rows.append((name, detail, year))
    return rows


# ---------------------------------------------------------------- document
def cvitems(items):
    if not items:
        return ""
    return "\\begin{cvitems}\n" + "\n".join(f"  \\item {i}" for i in items) + "\n\\end{cvitems}"


def build():
    L = []
    w = L.append
    w(r"""%% Generated by cv/build_cv.py from cv.html. Do not edit by hand.
\documentclass[11pt, letterpaper]{awesome-cv}
\geometry{left=1.6cm, top=1.3cm, right=1.6cm, bottom=1.6cm, footskip=.6cm}
\definecolor{awesome}{HTML}{5B3FA6}
\setbool{acvSectionColorHighlight}{true}
\renewcommand{\acvHeaderSocialSep}{\quad\textbar\quad}

\name{Michael L.}{Iuzzolino}
\position{%s}
\email{mliuzzolino@gmail.com}
\homepage{michael-iuzzolino.github.io}
\github{michael-iuzzolino}
\linkedin{michael-iuzzolino-3a060696}
\googlescholar{cjmjU5AAAAAJ}{Google Scholar}

\makecvfooter{\today}{Michael L. Iuzzolino~~~\textperiodcentered~~~Curriculum Vitae}{\thepage}

\begin{document}
\makecvheader[C]
""" % esc(header()))

    w(r"\cvsection{Research Interests}" + "\n")
    w(r"\begin{cvparagraph}" + "\n" + interests() + "\n" + r"\end{cvparagraph}" + "\n")

    for title, sec in (("Experience", "cv-experience"), ("Education", "cv-education")):
        w(r"\cvsection{%s}" % title)
        w(r"\begin{cventries}")
        for role, org, loc, date, items in timeline(sec):
            w(r"\cventry{%s}{%s}{%s}{%s}{%s}" % (role, org, loc, date, cvitems(items)))
            w("")
        w(r"\end{cventries}" + "\n")

    w(r"\cvsection{Skills}")
    w(r"\begin{cvskills}")
    for name, tags in skills():
        w(r"\cvskill{%s}{%s}" % (name, tags))
    w(r"\end{cvskills}" + "\n")

    w(r"\cvsection{Publications}")
    for name, items in pubs("cv-publications"):
        w(r"\needspace{5\baselineskip}\vspace{2mm}\cvsubsection{%s}" % esc(name))
        w(r"\begin{cvpubs}")
        for title, authors, venue, note in items:
            w(r"\cvpub{%s}{%s}{%s}{%s}" % (title, authors, venue, note))
        w(r"\end{cvpubs}" + "\n")

    w(r"\cvsection{Patents}")
    w(r"\begin{cvpubs}")
    for _, items in pubs("cv-patents"):
        for title, authors, venue, note in items:
            w(r"\cvpub{%s}{%s}{%s}{%s}" % (title, authors, venue, note))
    w(r"\end{cvpubs}" + "\n")

    w(r"\cvsection{Awards \& Honors}")
    w(r"\begin{cvhonors}")
    for name, detail, year in awards():
        w(r"\cvhonor{%s}{%s}{}{%s}" % (name, detail, year))
    w(r"\end{cvhonors}")
    w(r"\end{document}")
    return "\n".join(L)


PREAMBLE_EXTRA = r"""
\usepackage{needspace}
\let\origcvsection\cvsection
\renewcommand{\cvsection}[1]{\needspace{7\baselineskip}\origcvsection{#1}}
% Skills: fixed-width label column and a wrapping value column (the stock one overflows the margin).
\renewenvironment{cvskills}{%
  \vspace{\acvSectionContentTopSkip}\vspace{-2mm}
  \begin{center}\setlength\tabcolsep{0pt}\setlength{\extrarowheight}{0pt}
  \begin{tabular*}{\textwidth}{@{} >{\raggedleft\arraybackslash}p{3.7cm} @{\hspace{4mm}} >{\raggedright\arraybackslash}p{\textwidth - 3.7cm - 4mm} @{}}
}{\end{tabular*}\end{center}}
\renewcommand*{\cvskill}[2]{\skilltypestyle{#1} & \skillsetstyle{#2} \\[2.2mm]}

% Awards: a wider date column so ranges like 2016--2017 fit.
\renewenvironment{cvhonors}{%
  \vspace{\acvSectionContentTopSkip}\vspace{-2mm}
  \begin{center}\setlength\tabcolsep{0pt}\setlength{\extrarowheight}{0pt}
  \begin{tabular*}{\textwidth}{@{\extracolsep{\fill}} L{2.3cm} L{\textwidth - 2.3cm}}
}{\end{tabular*}\end{center}}
\renewcommand*{\cvhonor}[4]{\honordatestyle{#4} & \honorpositionstyle{#1}\ifempty{#2}{}{,} \honortitlestyle{#2} \\[0.6mm]}

% Publication list: bold title, authors beneath, venue on the right.
\newenvironment{cvpubs}{\vspace{\acvSectionContentTopSkip}\vspace{-1mm}\begin{center}}{\end{center}\vspace{-2mm}}
\newcommand*{\cvpub}[4]{%
  \vspace{-1.2mm}
  \setlength\tabcolsep{0pt}\setlength{\extrarowheight}{0pt}
  \begin{tabular*}{\textwidth}{@{\extracolsep{\fill}} L{\textwidth - 4.6cm} R{4.6cm}}
    {\bodyfontlight\fontsize{10pt}{1em}\selectfont\bfseries\color{darktext}#1} & {\fontsize{9pt}{1em}\bodyfont\slshape\color{awesome}#3} \\
    {\fontsize{8.6pt}{1.15em}\bodyfontlight\color{graytext}#2\ifstrempty{#4}{}{~~\textperiodcentered~~{\color{awesome}#4}}} & \\
  \end{tabular*}\par\vspace{0.9mm}
}
"""


def main():
    doc = build().replace(r"\begin{document}", PREAMBLE_EXTRA + "\n" + r"\begin{document}", 1)
    tex_path = os.path.join(CV_DIR, "cv.tex")
    open(tex_path, "w", encoding="utf-8").write(doc)
    exe = shutil.which("tectonic")
    if not exe:
        sys.exit("wrote cv/cv.tex; install Tectonic (brew install tectonic) to render the PDF")
    out_dir = os.path.join(ROOT, "CV_new")
    os.makedirs(out_dir, exist_ok=True)
    r = subprocess.run([exe, "-X", "compile", "--outdir", out_dir, tex_path], cwd=CV_DIR,
                       capture_output=True, text=True)
    if r.returncode != 0:
        sys.stderr.write(r.stdout[-3000:] + r.stderr[-3000:])
        sys.exit("ERROR: Tectonic failed")
    os.replace(os.path.join(out_dir, "cv.pdf"), os.path.join(out_dir, "CV.pdf"))
    print("OK: wrote cv/cv.tex and CV_new/CV.pdf")


if __name__ == "__main__":
    main()

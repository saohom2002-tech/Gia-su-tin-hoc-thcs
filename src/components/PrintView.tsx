import React, { useState, useEffect, useRef } from 'react';
import { QuizSession, StudentProfile, Question } from '../types/quiz';
import { Printer, ArrowLeft, FileText, Image as ImageIcon, RotateCcw } from 'lucide-react';
import schoolLogo from '../assets/logo-thcs-tan-binh.jpg';

const DEFAULT_SCHOOL_YEAR_TITLE = 'NĂM HỌC 2026 - 2027';

const escapeHtml = (str: string): string =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

interface PrintViewProps {
  session: QuizSession;
  onBack: () => void;
  studentProfile?: StudentProfile;
}

export const PrintView: React.FC<PrintViewProps> = ({ session, onBack, studentProfile }) => {
  const [includeAnswers, setIncludeAnswers] = useState<boolean>(true);
  const [includeExplanations, setIncludeExplanations] = useState<boolean>(false);
  const [useStudentInfo, setUseStudentInfo] = useState<boolean>(true);
  const [showSchoolLogo, setShowSchoolLogo] = useState<boolean>(true);
  const [customLogoUrl, setCustomLogoUrl] = useState<string>('');
  const [schoolYearTitle, setSchoolYearTitle] = useState<string>(DEFAULT_SCHOOL_YEAR_TITLE);
  const [authorName, setAuthorName] = useState<string>('');
  const logoInputRef = useRef<HTMLInputElement>(null);

  const defaultSchoolName = (() => {
    const rawSchool = (studentProfile?.schoolName || '').trim();
    if (!rawSchool || /^trường\s*thcs$/i.test(rawSchool)) {
      return 'TRƯỜNG THCS TÂN BÌNH';
    }
    return /^trường/i.test(rawSchool) ? rawSchool.toUpperCase() : `TRƯỜNG THCS ${rawSchool.toUpperCase()}`;
  })();

  const [schoolNameInput, setSchoolNameInput] = useState<string>(defaultSchoolName);
  const resolvedSchoolName = schoolNameInput.trim() || defaultSchoolName;
  const activeLogoSrc = customLogoUrl || schoolLogo;

  const handleUploadCustomLogo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert('Vui lòng chọn ảnh logo có dung lượng dưới 2MB!');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomLogoUrl(reader.result);
        setShowSchoolLogo(true);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const resolvedSubjectGrade = `Tin học ${session.grade || (studentProfile?.grade ? studentProfile.grade : 'THCS')}`;
  const resolvedDurationMinutes = Math.round(session.totalQuestions * 1.5);

  const printDocTitle = (() => {
    const base = (session.lessonTitle || 'ĐỀ KIỂM TRA TIN HỌC').trim();
    const yr = schoolYearTitle.trim();
    return yr ? `${base} - ${yr}` : base;
  })();

  // Tự động cập nhật tiêu đề trang in (document.title) theo tên bài kiểm tra
  useEffect(() => {
    const previousTitle = document.title;
    document.title = printDocTitle;
    return () => {
      document.title = previousTitle;
    };
  }, [printDocTitle]);

  const handlePrint = () => {
    document.body.classList.remove('printing-certificates');
    document.title = printDocTitle;
    window.print();
  };

  const setStudentExamPreset = () => {
    setIncludeAnswers(false);
    setIncludeExplanations(false);
  };

  const setTeacherKeyPreset = () => {
    setIncludeAnswers(true);
    setIncludeExplanations(true);
  };

  const optionLetters = ['A', 'B', 'C', 'D', 'E', 'F'];

  const getQuestionAnswerSummary = (q: Question): string => {
    const qType = q.type || 'multiple_choice';
    if (
      qType === 'multiple_select' ||
      (Array.isArray(q.correctAnswers) && q.correctAnswers.length > 1)
    ) {
      const indices =
        Array.isArray(q.correctAnswers) && q.correctAnswers.length > 0
          ? q.correctAnswers
          : [q.correctAnswer ?? 0];
      return indices.map((i) => optionLetters[i] || String.fromCharCode(65 + i)).join(', ');
    }
    if (qType === 'true_false' || (Array.isArray(q.trueFalseAnswers) && q.trueFalseAnswers.length > 0)) {
      if (Array.isArray(q.trueFalseAnswers) && q.trueFalseAnswers.length > 0) {
        return q.trueFalseAnswers
          .map((val, idx) => `${String.fromCharCode(97 + idx)}-${val ? 'Đ' : 'S'}`)
          .join(', ');
      }
      return (q.correctAnswer ?? 0) === 0 ? 'Đúng' : 'Sai';
    }
    if (qType === 'fill_blank') {
      return q.blankAnswers && q.blankAnswers.length > 0
        ? q.blankAnswers.join(', ')
        : 'Điền từ';
    }
    if (qType === 'matching') {
      if (q.correctMatches && Object.keys(q.correctMatches).length > 0) {
        return Object.entries(q.correctMatches)
          .map(([l, r]) => `${String(l).replace('left-', '')}-${String(r).replace('right-', '')}`)
          .join('; ');
      }
      return 'Nối cặp';
    }
    if (qType === 'drag_drop_order') {
      if (q.correctOrder && q.correctOrder.length > 0) {
        return q.correctOrder.map((id: string) => id.replace('step-', '')).join('→');
      }
      return 'Thứ tự';
    }
    return optionLetters[q.correctAnswer ?? 0] || 'A';
  };

  const formatQuestionStem = (text: string, qType: string): string => {
    const raw = String(text || '');
    if (qType === 'fill_blank') {
      return raw.replace(/\[(\d+)\]/g, '............ ($1) ............');
    }
    return raw;
  };

  const formatMatchingAnswerText = (q: Question): string => {
    const leftItems = q.matchingLeft || [];
    const rightItems = q.matchingRight || [];
    return Object.entries(q.correctMatches || {})
      .map(([lId, rId]) => {
        const lIdx = leftItems.findIndex((item) => item.id === lId);
        const rIdx = rightItems.findIndex((item) => item.id === rId);
        const leftLabel = lIdx >= 0 ? String(lIdx + 1) : String(lId).replace(/^left-/i, '');
        const rightLabel =
          rIdx >= 0 ? String.fromCharCode(97 + rIdx) : String(rId).replace(/^right-/i, '');
        return `${leftLabel}-${rightLabel}`;
      })
      .join('; ');
  };

  // Xuất file Word (.doc) chuẩn Times New Roman, khổ A4 để giáo viên chỉnh sửa dễ dàng
  const handleExportWord = () => {
    const studentNameHtml =
      useStudentInfo && studentProfile?.fullName
        ? `<b><u>${escapeHtml(studentProfile.fullName)}</u></b>`
        : '...........................................';
    const studentClassHtml =
      useStudentInfo && studentProfile?.className
        ? `<b>${escapeHtml(studentProfile.className)}</b>`
        : `${escapeHtml(String(session.gradeNumber || ''))}........`;

    const questionsHtml = session.questions
      .map((q, idx) => {
        const qType = q.type || 'multiple_choice';
        const qTextHtml = escapeHtml(formatQuestionStem(q.question, qType)).replace(/\n/g, '<br/>');
        let bodyHtml = '';

        if (qType === 'true_false' && Array.isArray(q.trueFalseAnswers) && q.trueFalseAnswers.length > 0) {
          const rows = q.options
            .map((stmt, sIdx) => {
              const cleanStmt = escapeHtml(String(stmt || '').replace(/^[a-dA-D][.)]\s*/, ''));
              return `
                <tr>
                  <td style="padding:3pt 6pt 3pt 14pt; vertical-align:top; border:none;">
                    <b>${String.fromCharCode(97 + sIdx)})</b> ${cleanStmt}
                  </td>
                  <td style="padding:3pt 0; width:130pt; text-align:right; vertical-align:top; white-space:nowrap; border:none;">
                    [ &nbsp; ] Đúng &nbsp;&nbsp; [ &nbsp; ] Sai
                  </td>
                </tr>`;
            })
            .join('');
          bodyHtml = `<table style="width:100%; border-collapse:collapse; margin-top:3pt;">${rows}</table>`;

          if (includeExplanations) {
            const tfSummary = q.trueFalseAnswers
              .map((v, i) => `${String.fromCharCode(97 + i)}) ${v ? 'Đúng' : 'Sai'}`)
              .join(' ; ');
            bodyHtml += `<p style="margin:4pt 0 0 14pt; font-size:11.5pt; font-style:italic; color:#334155;"><b>Đáp án: ${escapeHtml(tfSummary)}</b>${q.explanation ? ' - ' + escapeHtml(q.explanation) : ''}</p>`;
          }
        } else if (qType === 'fill_blank') {
          bodyHtml = `<p style="margin:3pt 0 0 14pt; font-size:12pt;"><b>Từ / cụm từ gợi ý:</b> ${escapeHtml(q.wordBank?.join('  |  ') || '')}</p>`;
          if (includeExplanations) {
            const blanks = q.blankAnswers?.map((w, i) => `(${i + 1}) ${w}`).join('; ') || '';
            bodyHtml += `<p style="margin:4pt 0 0 14pt; font-size:11.5pt; font-style:italic; color:#334155;"><b>Đáp án điền:</b> ${escapeHtml(blanks)}${q.explanation ? ' - ' + escapeHtml(q.explanation) : ''}</p>`;
          }
        } else if (qType === 'matching') {
          const leftHtml = (q.matchingLeft || [])
            .map((l, lIdx) => `<div style="margin:2pt 0;"><b>${lIdx + 1}.</b> ${escapeHtml(l.text)}</div>`)
            .join('');
          const rightHtml = (q.matchingRight || [])
            .map((r, rIdx) => `<div style="margin:2pt 0;"><b>${String.fromCharCode(97 + rIdx)})</b> ${escapeHtml(r.text)}</div>`)
            .join('');
          bodyHtml = `
            <table style="width:96%; margin:4pt 0 0 14pt; border-collapse:collapse; font-size:12pt;">
              <tr>
                <td style="width:50%; border:1px solid #64748b; padding:5pt; font-weight:bold; background:#f8fafc;">Cột A</td>
                <td style="width:50%; border:1px solid #64748b; padding:5pt; font-weight:bold; background:#f8fafc;">Cột B</td>
              </tr>
              <tr>
                <td style="width:50%; border:1px solid #64748b; padding:5pt; vertical-align:top;">${leftHtml}</td>
                <td style="width:50%; border:1px solid #64748b; padding:5pt; vertical-align:top;">${rightHtml}</td>
              </tr>
            </table>`;
          if (includeExplanations) {
            const matches = formatMatchingAnswerText(q);
            bodyHtml += `<p style="margin:4pt 0 0 14pt; font-size:11.5pt; font-style:italic; color:#334155;"><b>Đáp án ghép:</b> ${escapeHtml(matches)}${q.explanation ? ' - ' + escapeHtml(q.explanation) : ''}</p>`;
          }
        } else if (qType === 'drag_drop_order') {
          const itemsHtml = (q.orderItems || [])
            .map((it) => `<div style="margin:2pt 0 2pt 14pt;">[ &nbsp; ] ${escapeHtml(it.text)}</div>`)
            .join('');
          bodyHtml = `<div style="margin-top:3pt;">${itemsHtml}</div>`;
          if (includeExplanations) {
            const orderText = (q.correctOrder || [])
              .map((id, i) => {
                const it = q.orderItems?.find((x) => x.id === id);
                return `(${i + 1}) ${it?.text || ''}`;
              })
              .join(' → ');
            bodyHtml += `<p style="margin:4pt 0 0 14pt; font-size:11.5pt; font-style:italic; color:#334155;"><b>Thứ tự chuẩn:</b> ${escapeHtml(orderText)}${q.explanation ? ' - ' + escapeHtml(q.explanation) : ''}</p>`;
          }
        } else {
          // Trắc nghiệm (nhiều lựa chọn)
          const opts = (q.options || []).map((opt, optIdx) => ({
            letter: optionLetters[optIdx] || String.fromCharCode(65 + optIdx),
            text: escapeHtml(String(opt || '').replace(/^[A-Fa-f][.)]\s*/, '')),
          }));
          const isLongOption = opts.some((o) => o.text.length > 52);

          if (isLongOption) {
            bodyHtml = opts
              .map(
                (o) =>
                  `<p style="margin:2pt 0 2pt 16pt; font-size:12.5pt;"><b>${o.letter}.</b> ${o.text}</p>`
              )
              .join('');
          } else {
            let rowsHtml = '';
            for (let i = 0; i < opts.length; i += 2) {
              const left = opts[i];
              const right = opts[i + 1];
              rowsHtml += `
                <tr>
                  <td style="width:50%; padding:2pt 8pt 2pt 16pt; vertical-align:top; border:none;">
                    <b>${left.letter}.</b> ${left.text}
                  </td>
                  <td style="width:50%; padding:2pt 0 2pt 8pt; vertical-align:top; border:none;">
                    ${right ? `<b>${right.letter}.</b> ${right.text}` : ''}
                  </td>
                </tr>`;
            }
            bodyHtml = `<table style="width:100%; border-collapse:collapse; margin-top:2pt;">${rowsHtml}</table>`;
          }

          if (includeExplanations) {
            bodyHtml += `<p style="margin:4pt 0 0 16pt; font-size:11.5pt; font-style:italic; color:#334155;"><b>Đáp án: ${escapeHtml(getQuestionAnswerSummary(q))}</b>${q.explanation ? ' - ' + escapeHtml(q.explanation) : ''}</p>`;
          }
        }

        return `
          <div style="margin-bottom:10pt; page-break-inside:avoid;">
            <p style="margin:0 0 3pt 0; font-size:13pt; line-height:1.35;">
              <b>Câu ${idx + 1}:</b> ${qTextHtml}
            </p>
            ${bodyHtml}
          </div>`;
      })
      .join('');

    // Bảng đáp án ở cuối (chia mỗi bảng tối đa 10 cột để không tràn trang Word)
    let answerTableHtml = '';
    if (includeAnswers && session.questions.length > 0) {
      const chunks: { q: Question; idx: number }[][] = [];
      for (let i = 0; i < session.questions.length; i += 10) {
        chunks.push(
          session.questions.slice(i, i + 10).map((q, offset) => ({ q, idx: i + offset }))
        );
      }

      const tablesHtml = chunks
        .map((chunk) => {
          const headerCells = chunk
            .map(
              ({ idx }) =>
                `<th style="border:1px solid #475569; padding:4pt 2pt; background:#f1f5f9; font-size:11pt; text-align:center;">C${idx + 1}</th>`
            )
            .join('');
          const valueCells = chunk
            .map(
              ({ q }) =>
                `<td style="border:1px solid #475569; padding:5pt 2pt; font-size:11.5pt; font-weight:bold; color:#1d4ed8; text-align:center;">${escapeHtml(getQuestionAnswerSummary(q))}</td>`
            )
            .join('');
          return `
            <table style="width:100%; border-collapse:collapse; margin-bottom:8pt; table-layout:fixed;">
              <tr>${headerCells}</tr>
              <tr>${valueCells}</tr>
            </table>`;
        })
        .join('');

      answerTableHtml = `
        <div style="margin-top:16pt; padding-top:10pt; border-top:1.5pt dashed #94a3b8; page-break-inside:avoid;">
          <p style="text-align:center; font-weight:bold; font-size:13pt; margin:0 0 8pt 0;">
            BẢNG ĐÁP ÁN THAM KHẢO
          </p>
          ${tablesHtml}
        </div>`;
    }

    const schoolYearRowHtml = schoolYearTitle.trim()
      ? `<div style="font-weight:bold; text-transform:uppercase; color:#1e3a8a; margin-bottom:2pt;">${escapeHtml(schoolYearTitle.trim())}</div>`
      : '';

    const wordDocHtml = `<!DOCTYPE html>
<html xmlns:o="urn:schemas-microsoft-com:office:office"
      xmlns:w="urn:schemas-microsoft-com:office:word"
      xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtml(printDocTitle)}</title>
  <!--[if gte mso 9]>
  <xml>
    <w:WordDocument>
      <w:View>Print</w:View>
      <w:Zoom>100</w:Zoom>
      <w:DoNotOptimizeForBrowser/>
    </w:WordDocument>
  </xml>
  <![endif]-->
  <style>
    @page Section1 {
      size: 21cm 29.7cm;
      margin: 1.5cm 1.5cm 1.5cm 2cm;
      mso-header-margin: 1cm;
      mso-footer-margin: 1cm;
    }
    div.Section1 { page: Section1; }
    body {
      font-family: "Times New Roman", Times, serif;
      font-size: 13pt;
      line-height: 1.3;
      color: #0f172a;
    }
    p { margin: 0 0 4pt 0; }
    table { font-family: "Times New Roman", Times, serif; font-size: 12.5pt; }
  </style>
</head>
<body>
  <div class="Section1">
    <table style="width:100%; border-collapse:collapse; border-bottom:1.5pt solid #1e293b; margin-bottom:10pt;">
      <tr>
        <td style="width:55%; vertical-align:top; padding-bottom:8pt; font-size:12pt; line-height:1.4; border:none;">
          <div style="font-weight:bold; text-transform:uppercase;">${escapeHtml(resolvedSchoolName)}</div>
          <div>Họ và tên học sinh: ${studentNameHtml}</div>
          <div>Lớp: ${studentClassHtml} &nbsp;&nbsp; Số thứ tự: ..................</div>
        </td>
        <td style="width:45%; vertical-align:top; text-align:right; padding-bottom:8pt; font-size:12pt; line-height:1.4; border:none;">
          ${schoolYearRowHtml}
          <div>Môn: <b>${escapeHtml(resolvedSubjectGrade)}</b></div>
          <div>Thời gian làm bài: <b>${resolvedDurationMinutes} phút</b></div>
        </td>
      </tr>
    </table>

    <div style="text-align:center; margin-bottom:14pt;">
      <p style="font-size:15pt; font-weight:bold; text-transform:uppercase; margin:0 0 3pt 0;">
        ${escapeHtml(session.lessonTitle)}
      </p>
      <p style="font-size:11.5pt; font-style:italic; color:#475569; margin:0;">
        (Đề gồm ${session.totalQuestions} câu hỏi trắc nghiệm khách quan • Biên soạn: ${authorName.trim() ? escapeHtml(authorName.trim()) : '............................'})
      </p>
    </div>

    ${questionsHtml}
    ${answerTableHtml}
  </div>
</body>
</html>`;

    const blob = new Blob(['\ufeff', wordDocHtml], {
      type: 'application/msword;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    const safeFileName = (session.lessonTitle || 'De_kiem_tra_Tin_hoc')
      .replace(/[\\/:*?"<>|]+/g, '')
      .replace(/\s+/g, '_')
      .slice(0, 80);
    link.href = url;
    link.download = `${safeFileName}.doc`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-16 print:max-w-none print:pb-0 print:space-y-0">
      {/* Top Bar (Hidden during print) */}
      <div className="no-print bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs sm:text-sm font-semibold transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Quay lại</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={setStudentExamPreset}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all border ${
              !includeAnswers && !includeExplanations
                ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Đề thi học sinh (Ẩn đáp án)
          </button>
          <button
            type="button"
            onClick={setTeacherKeyPreset}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all border ${
              includeAnswers && includeExplanations
                ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
            }`}
          >
            Đề giáo viên (Kèm đáp án & Lời giải)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-semibold">
          <label className="flex items-center gap-1.5 cursor-pointer text-slate-700">
            <input
              type="checkbox"
              checked={includeAnswers}
              onChange={(e) => setIncludeAnswers(e.target.checked)}
              className="accent-indigo-600 rounded"
            />
            <span>Kèm bảng đáp án đúng ở cuối</span>
          </label>

          <label className="flex items-center gap-1.5 cursor-pointer text-slate-700">
            <input
              type="checkbox"
              checked={includeExplanations}
              onChange={(e) => setIncludeExplanations(e.target.checked)}
              className="accent-indigo-600 rounded"
            />
            <span>Kèm lời giải chi tiết dưới mỗi câu</span>
          </label>

          {studentProfile && (
            <label className="flex items-center gap-1.5 cursor-pointer text-slate-700">
              <input
                type="checkbox"
                checked={useStudentInfo}
                onChange={(e) => setUseStudentInfo(e.target.checked)}
                className="accent-indigo-600 rounded"
              />
              <span>In kèm tên học sinh ({studentProfile.fullName} - {studentProfile.className})</span>
            </label>
          )}

          <label className="flex items-center gap-1.5 cursor-pointer text-slate-700">
            <input
              type="checkbox"
              checked={showSchoolLogo}
              onChange={(e) => setShowSchoolLogo(e.target.checked)}
              className="accent-indigo-600 rounded"
            />
            <span>Hiện logo trường</span>
          </label>

          {showSchoolLogo && (
            <div className="inline-flex items-center gap-1">
              <input
                ref={logoInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadCustomLogo}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => logoInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 font-bold text-[11px] transition-colors cursor-pointer"
                title="Tải ảnh logo của trường khác từ máy tính để gắn lên đề thi"
              >
                <ImageIcon className="w-3.5 h-3.5 text-indigo-600" />
                <span>{customLogoUrl ? 'Đổi logo khác' : 'Chọn logo trường khác'}</span>
              </button>
              {customLogoUrl && (
                <button
                  type="button"
                  onClick={() => setCustomLogoUrl('')}
                  className="p-1 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-500 hover:text-slate-800 cursor-pointer"
                  title="Quay về logo mặc định"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleExportWord}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold transition-all shadow-md shadow-emerald-600/20 cursor-pointer"
            title="Tải về file Word (.doc) phông Times New Roman để chỉnh sửa trực tiếp"
          >
            <FileText className="w-4 h-4" />
            <span>Xuất file Word (.doc)</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold transition-all shadow-md shadow-indigo-600/20 cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>In đề thi / Lưu PDF</span>
          </button>
        </div>

        {/* Ô tùy chỉnh nhanh tên trường, năm học và tên giáo viên biên soạn trên bản in và file Word */}
        <div className="w-full pt-2 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
          <div className="flex items-center gap-2">
            <label htmlFor="print-school-name-input" className="font-bold text-slate-700 shrink-0">
              Trường:
            </label>
            <input
              id="print-school-name-input"
              type="text"
              value={schoolNameInput}
              onChange={(e) => setSchoolNameInput(e.target.value)}
              placeholder="Nhập tên trường..."
              className="flex-1 min-w-0 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800 font-semibold"
            />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="print-exam-header-input" className="font-bold text-slate-700 shrink-0">
              Năm học:
            </label>
            <input
              id="print-exam-header-input"
              type="text"
              value={schoolYearTitle}
              onChange={(e) => setSchoolYearTitle(e.target.value)}
              placeholder={DEFAULT_SCHOOL_YEAR_TITLE}
              className="flex-1 min-w-0 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800 font-semibold"
            />
          </div>
          <div className="flex items-center gap-2">
            <label htmlFor="print-exam-author-input" className="font-bold text-slate-700 shrink-0">
              Biên soạn:
            </label>
            <input
              id="print-exam-author-input"
              type="text"
              value={authorName}
              onChange={(e) => setAuthorName(e.target.value)}
              placeholder="Giáo viên tự nhập tên vào đây..."
              className="flex-1 min-w-0 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-hidden focus:ring-2 focus:ring-indigo-500 text-slate-800 font-semibold"
            />
          </div>
        </div>
      </div>

      {/* Printable Sheet */}
      <div className="bg-white p-8 sm:p-12 rounded-3xl border border-slate-200 shadow-sm text-slate-900 print:border-none print:shadow-none print:p-0">
        {/* Header exam style */}
        <div className="border-b-2 border-slate-800 pb-4 mb-6">
          <div className="grid grid-cols-2 gap-4 text-xs font-serif leading-relaxed mb-4">
            <div className="flex items-start gap-3">
              {showSchoolLogo && (
                <img
                  src={activeLogoSrc}
                  alt="Logo trường"
                  className="w-12 h-12 rounded-full object-contain shrink-0 border border-slate-300 p-0.5 print:border-none"
                />
              )}
              <div>
                <p className="font-bold uppercase tracking-wider">
                  {resolvedSchoolName}
                </p>
                <p>
                  Họ và tên học sinh:{' '}
                  {useStudentInfo && studentProfile?.fullName ? (
                    <strong className="underline underline-offset-2 font-bold">{studentProfile.fullName}</strong>
                  ) : (
                    '...........................................'
                  )}
                </p>
                <p>
                  Lớp:{' '}
                  {useStudentInfo && studentProfile?.className ? (
                    <strong className="font-bold">{studentProfile.className}</strong>
                  ) : (
                    `${session.gradeNumber || ''}........`
                  )}{' '}
                  Số thứ tự: ..................
                </p>
              </div>
            </div>
            <div className="text-right">
              {schoolYearTitle.trim() && (
                <p className="font-bold uppercase tracking-wider text-indigo-900">
                  {schoolYearTitle.trim()}
                </p>
              )}
              <p>Môn: <strong>{resolvedSubjectGrade}</strong></p>
              <p>Thời gian làm bài: <strong>{resolvedDurationMinutes} phút</strong></p>
            </div>
          </div>

          <div className="text-center space-y-1">
            <h1 className="text-lg sm:text-xl font-bold uppercase tracking-wide">
              {session.lessonTitle}
            </h1>
            <p className="text-xs italic text-slate-600">
              (Đề gồm {session.totalQuestions} câu hỏi trắc nghiệm khách quan • Biên soạn:{' '}
              {authorName.trim() ? authorName.trim() : '............................'})
            </p>
          </div>
        </div>

        {/* Questions list for printing */}
        <div className="space-y-6">
          {session.questions.map((q, idx) => {
            const qType = q.type || 'multiple_choice';

            return (
              <div key={q.id} className="print-break-inside-avoid space-y-2">
                <div className="text-sm font-semibold flex items-start gap-1.5 leading-relaxed">
                  <span className="font-bold shrink-0">Câu {idx + 1}:</span>
                  <span className="whitespace-pre-line">{formatQuestionStem(q.question, qType)}</span>
                </div>

                {qType === 'true_false' && Array.isArray(q.trueFalseAnswers) && q.trueFalseAnswers.length > 0 ? (
                  <div className="pl-4 text-xs sm:text-sm space-y-1.5">
                    {q.options.map((stmt, sIdx) => {
                      const cleanStmt = String(stmt || '').replace(/^[a-dA-D][.)]\s*/, '');
                      return (
                        <div key={sIdx} className="flex items-start justify-between gap-4 py-0.5">
                          <div>
                            <span className="font-bold">{String.fromCharCode(97 + sIdx)})</span> {cleanStmt}
                          </div>
                          <div className="shrink-0 font-semibold text-slate-600">
                            [ &nbsp; ] Đúng &nbsp;&nbsp; [ &nbsp; ] Sai
                          </div>
                        </div>
                      );
                    })}
                    {includeExplanations && (
                      <div className="mt-2 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 italic">
                        <strong>
                          Đáp án:{' '}
                          {q.trueFalseAnswers
                            .map((v, i) => `${String.fromCharCode(97 + i)}) ${v ? 'Đúng' : 'Sai'}`)
                            .join(' ; ')}
                        </strong>{' '}
                        - {q.explanation}
                      </div>
                    )}
                  </div>
                ) : qType === 'fill_blank' ? (
                  <div className="pl-4 text-xs space-y-1">
                    <div className="text-slate-600">
                      <strong>Từ / cụm từ gợi ý:</strong> {q.wordBank?.join('  |  ')}
                    </div>
                    {includeExplanations && (
                      <div className="mt-2 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 italic">
                        <strong>Đáp án điền:</strong> {q.blankAnswers?.map((w, i) => `(${i + 1}) ${w}`).join('; ')} - {q.explanation}
                      </div>
                    )}
                  </div>
                ) : qType === 'matching' ? (
                  <div className="pl-4 text-xs space-y-2">
                    <div className="grid grid-cols-2 gap-4 border border-slate-300 p-2.5 rounded-lg bg-slate-50/50">
                      <div>
                        <div className="font-bold border-b border-slate-300 pb-1 mb-1">Cột A:</div>
                        {q.matchingLeft?.map((l, lIdx) => (
                          <div key={l.id} className="py-0.5">
                            <strong>{lIdx + 1}.</strong> {l.text}
                          </div>
                        ))}
                      </div>
                      <div>
                        <div className="font-bold border-b border-slate-300 pb-1 mb-1">Cột B:</div>
                        {q.matchingRight?.map((r, rIdx) => (
                          <div key={r.id} className="py-0.5">
                            <strong>{String.fromCharCode(97 + rIdx)})</strong> {r.text}
                          </div>
                        ))}
                      </div>
                    </div>
                    {includeExplanations && (
                      <div className="mt-2 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 italic">
                        <strong>Đáp án ghép:</strong> {formatMatchingAnswerText(q)} - {q.explanation}
                      </div>
                    )}
                  </div>
                ) : qType === 'drag_drop_order' ? (
                  <div className="pl-4 text-xs space-y-1">
                    <div className="text-slate-600 space-y-0.5">
                      {q.orderItems?.map((it, i) => (
                        <div key={it.id}>[  ] {it.text}</div>
                      ))}
                    </div>
                    {includeExplanations && (
                      <div className="mt-2 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 italic">
                        <strong>Thứ tự chuẩn:</strong> {q.correctOrder?.map((id, i) => {
                          const it = q.orderItems?.find((x) => x.id === id);
                          return `(${i + 1}) ${it?.text}`;
                        }).join(' → ')} - {q.explanation}
                      </div>
                    )}
                  </div>
                ) : (
                  /* Multiple choice */
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5 text-xs sm:text-sm pl-4">
                      {q.options.map((opt, optIdx) => {
                        const cleanOpt = String(opt || '').replace(/^[A-Fa-f][.)]\s*/, '');
                        return (
                          <div key={optIdx} className="flex items-start gap-1.5">
                            <span className="font-bold">{optionLetters[optIdx]}.</span>
                            <span>{cleanOpt}</span>
                          </div>
                        );
                      })}
                    </div>

                    {includeExplanations && (
                      <div className="mt-2 p-2 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 italic">
                        <strong>Đáp án: {getQuestionAnswerSummary(q)}</strong> - {q.explanation}
                      </div>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>

        {/* Answer Table at the bottom */}
        {includeAnswers && (
          <div className="mt-10 pt-6 border-t-2 border-dashed border-slate-300 print-break-inside-avoid">
            <h3 className="font-bold text-sm uppercase text-center mb-3">
              BẢNG ĐÁP ÁN THAM KHẢO
            </h3>
            <div className="grid grid-cols-5 sm:grid-cols-10 border border-slate-400 text-center text-xs">
              {session.questions.map((q, idx) => (
                <div key={q.id} className="border border-slate-300 p-1 flex flex-col justify-between min-h-[52px]">
                  <div className="font-bold text-slate-500 text-[10px]">C{idx + 1}</div>
                  <div className="font-extrabold text-indigo-700 text-xs sm:text-sm break-words line-clamp-2 px-0.5">
                    {getQuestionAnswerSummary(q)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

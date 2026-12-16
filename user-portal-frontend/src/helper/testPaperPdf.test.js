import jsPDF from "jspdf";
import {
  formatCorrectAnswerText,
  downloadQuestionPaperPdf,
  downloadAnswerKeyPdf,
} from "./testPaperPdf";

const mockSave = jest.fn();
const mockText = jest.fn();
const mockSetFontSize = jest.fn();
const mockSetTextColor = jest.fn();

jest.mock("jspdf", () => jest.fn());

const mockAutoTable = jest.fn();
jest.mock("jspdf-autotable", () => ({
  __esModule: true,
  default: (...args) => mockAutoTable(...args),
}));

describe("testPaperPdf helper", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jsPDF.mockImplementation(() => ({
      save: mockSave,
      text: mockText,
      setFontSize: mockSetFontSize,
      setTextColor: mockSetTextColor,
    }));
  });

  test("formatCorrectAnswerText formats SINGLE, MULTIPLE, NUMERICAL, and placeholder options", () => {
    expect(
      formatCorrectAnswerText({
        questionType: "SINGLE",
        options: [" A", "  B", "   C", "    D"],
        answer: "    D",
      })
    ).toBe("D");

    expect(
      formatCorrectAnswerText({
        questionType: "SINGLE",
        options: [" 1", "  2", "   3", "    4"],
        answer: "  2",
      })
    ).toBe("B (2)");

    expect(
      formatCorrectAnswerText({
        questionType: "SINGLE",
        options: [" ", "  ", "   ", "    "],
        answer: " ",
      })
    ).toBe("A");

    expect(
      formatCorrectAnswerText({
        questionType: "MULTIPLE",
        options: ["10 m", "20 m", "30 m", "40 m"],
        answer: "10 m, 30 m",
      })
    ).toBe("A (10 m), C (30 m)");

    expect(
      formatCorrectAnswerText({
        questionType: "NUMERICAL",
        options: [" ", "  ", "   ", "    "],
        answer: "42.5",
      })
    ).toBe("42.5");
  });

  test("downloadQuestionPaperPdf omits answers and explanations", () => {
    const writtenChunks = [];
    const mockOpen = jest.spyOn(window, "open").mockReturnValue({
      document: {
        open: jest.fn(),
        write: (html) => writtenChunks.push(html),
        close: jest.fn(),
      },
    });

    downloadQuestionPaperPdf({
      testTitle: "Part Test 3",
      targetClassName: "JEE 12",
      maxmarks: 8,
      duration: 3600,
      questions: [
        {
          body: "What is 2 + 2?",
          options: ["3", "4", "5", "6"],
          answer: "4",
          explanation: "SECRET_EXPLANATION_SHOULD_NOT_APPEAR",
          marks: 4,
          subjectName: "Mathematics",
          questionType: "SINGLE",
        },
        {
          body: "Find integer value",
          options: [],
          answer: "99",
          explanation: "ANOTHER_SECRET",
          marks: 4,
          subjectName: "Physics",
          questionType: "NUMERICAL",
        },
      ],
    });

    expect(mockOpen).toHaveBeenCalledTimes(1);
    const html = writtenChunks.join("");
    expect(html).toContain("Part Test 3");
    expect(html).toContain("What is 2 + 2?");
    expect(html).toContain("Find integer value");
    expect(html).not.toContain("SECRET_EXPLANATION_SHOULD_NOT_APPEAR");
    expect(html).not.toContain("ANOTHER_SECRET");
    expect(html).not.toContain("(Correct Answer)");
    expect(html).not.toContain(">99<");

    mockOpen.mockRestore();
  });

  test("downloadAnswerKeyPdf creates table with Q. No. and Correct Answer only", () => {
    downloadAnswerKeyPdf({
      testTitle: "Part Test 3 (XII JEE)",
      targetClassName: "JEE-Mains",
      questions: [
        { questionType: "SINGLE", options: [" A", "  B", "   C", "    D"], answer: "  B" },
        { questionType: "NUMERICAL", options: [], answer: "7" },
      ],
    });

    expect(mockAutoTable).toHaveBeenCalledTimes(1);
    const tableOptions = mockAutoTable.mock.calls[0][1];
    expect(tableOptions.head).toEqual([["Q. No.", "Correct Answer"]]);
    expect(tableOptions.body).toEqual([
      ["Q1", "B"],
      ["Q2", "7"],
    ]);
    expect(mockSave).toHaveBeenCalledWith("Part_Test_3_(XII_JEE)_Answer_Key.pdf");
  });
});

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  GraduationCap,
  Calendar,
  Clock,
  BookOpen,
  Plus,
  Trash2,
  CheckCircle,
  Circle,
  Sparkles,
  Flame,
  Award,
  BookMarked,
  Brain,
  Play,
  Pause,
  RotateCcw,
  BookOpenCheck,
  ChevronRight,
  HelpCircle,
  AlertTriangle,
  Lightbulb,
  Check,
  X,
  Send,
  Loader2,
  User,
  Edit,
  School,
  Menu,
  Bookmark,
  FileText,
  Inbox,
  Eye,
  ArrowLeft
} from "lucide-react";
import Markdown from "react-markdown";

const formatTimeWithAmPm = (timeStr: string): string => {
  if (!timeStr) return "";
  const parts = timeStr.split(":");
  if (parts.length < 2) return timeStr;
  let hours = parseInt(parts[0], 10);
  const minutes = parts[1];
  if (isNaN(hours)) return timeStr;
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  hours = hours ? hours : 12; // the hour '0' should be '12'
  return `${hours.toString().padStart(2, "0")}:${minutes} ${ampm}`;
};

const generateTimeOptions = (): string[] => {
  const options: string[] = [];
  for (let hour = 0; hour < 24; hour++) {
    for (let min of ["00", "15", "30", "45"]) {
      const hh = hour.toString().padStart(2, "0");
      options.push(`${hh}:${min}`);
    }
  }
  return options;
};

const TIME_OPTIONS = generateTimeOptions();

interface StudentProfile {
  name: string;
  email: string;
  university: string;
  major: string;
  year: string;
  studentId: string;
}

interface StudentSpaceProps {
  user: { name: string; email: string } | null;
  isSidebarOpen?: boolean;
  onOpenSidebar?: () => void;
}

interface AcademicTask {
  id: string;
  title: string;
  startTime: string;
  endTime: string;
  dueDate: string;
  completed: boolean;
  priority?: 'High' | 'Medium' | 'Low';
  category?: string;
  status?: 'todo' | 'in_progress' | 'done';
}

interface CourseGrade {
  id: string;
  name: string;
  credits: number;
  grade: "A" | "B" | "C" | "D" | "F";
}

interface Flashcard {
  question: string;
  answer: string;
  flipped?: boolean;
}

interface QuizQuestion {
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  selectedAnswer?: number | null;
}

export default function StudentSpace({ user, isSidebarOpen = true, onOpenSidebar }: StudentSpaceProps) {
  // --- Student Profile Details State ---
  const [profile, setProfile] = useState<StudentProfile>(() => {
    const stored = localStorage.getItem("student_profile");
    if (stored) {
      try {
        return JSON.parse(stored);
      } catch (e) {
        // ignore
      }
    }
    return {
      name: user?.name || "Sirisha Killamsetti",
      email: user?.email || "sirishakillamsetti61@gmail.com",
      university: "State Technological University",
      major: "Computer Science & Engineering",
      year: "Junior (Year 3)",
      studentId: "STU-2026-8942"
    };
  });

  useEffect(() => {
    localStorage.setItem("student_profile", JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    if (user) {
      setProfile(prev => {
        if (prev.email !== user.email || prev.name !== user.name) {
          const updated = {
            ...prev,
            name: user.name,
            email: user.email
          };
          localStorage.setItem("student_profile", JSON.stringify(updated));
          return updated;
        }
        return prev;
      });
    }
  }, [user]);

  // --- Persistent States (LocalStorage) ---
  const [tasks, setTasks] = useState<AcademicTask[]>(() => {
    const stored = localStorage.getItem("student_tasks");
    return stored ? JSON.parse(stored) : [
      { id: "1", title: "Complete Calculus Problem Set 4", startTime: "09:00", endTime: "10:30", dueDate: "2026-06-25", completed: false },
      { id: "2", title: "Review midterm summary slides", startTime: "11:00", endTime: "12:30", dueDate: "2026-06-28", completed: false },
      { id: "3", title: "Physics Lab Experiment Report", startTime: "14:00", endTime: "15:30", dueDate: "2026-06-30", completed: true }
    ];
  });

  const [courses, setCourses] = useState<CourseGrade[]>(() => {
    const stored = localStorage.getItem("student_courses");
    return stored ? JSON.parse(stored) : [
      { id: "1", name: "CS 202 - Data Structures", credits: 4, grade: "A" },
      { id: "2", name: "MATH 101 - Calculus I", credits: 3, grade: "B" },
      { id: "3", name: "PHYS 112 - Physics Mechanics", credits: 4, grade: "A" },
      { id: "4", name: "ENG 105 - Creative Writing", credits: 3, grade: "A" }
    ];
  });

  const [streak, setStreak] = useState<number>(() => {
    const stored = localStorage.getItem("student_streak");
    return stored ? parseInt(stored, 10) : 3;
  });

  const [lastLoggedStudy, setLastLoggedStudy] = useState<string>(() => {
    return localStorage.getItem("student_last_logged") || "";
  });

  // --- Active Tab ---
  const [activeTab, setActiveTab] = useState<"dashboard" | "tasks" | "gpa" | "timer" | "ai-companion">("dashboard");
  const [taskToDelete, setTaskToDelete] = useState<string | null>(null);

  // --- New Sub-module Navigation State ---
  const [tasksSubTab, setTasksSubTab] = useState<"all" | "kanban" | "matrix">("all");
  const [timerSubTab, setTimerSubTab] = useState<"pomodoro" | "soundscapes" | "insights">("pomodoro");
  const [aiSubTab, setAiSubTab] = useState<"generator" | "notepad" | "library">("generator");

  // --- Task Form State ---
  const [newTaskTitle, setNewTaskTitle] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [newTaskDate, setNewTaskDate] = useState("");
  const [newTaskPriority, setNewTaskPriority] = useState<"High" | "Medium" | "Low">("Medium");
  const [newTaskCategory, setNewTaskCategory] = useState("General");

  // --- Deep Focus Timer / Task Focus ---
  const [focusTask, setFocusTask] = useState<string>("");
  const [focusSessionsCount, setFocusSessionsCount] = useState<number>(() => {
    return Number(localStorage.getItem("student_focus_sessions_count") || "0");
  });
  const [totalFocusMinutes, setTotalFocusMinutes] = useState<number>(() => {
    return Number(localStorage.getItem("student_total_focus_minutes") || "0");
  });

  // --- Ambient Audio State ---
  const [playingAmbient, setPlayingAmbient] = useState<"none" | "brownian" | "celestial" | "waves">("none");
  const [ambientVolume, setAmbientVolume] = useState<number>(0.5);
  const ambientAudioRef = useRef<{
    ctx: AudioContext | null;
    noiseSource: AudioBufferSourceNode | null;
    oscillators: OscillatorNode[];
    gainNode: GainNode | null;
    lfo: OscillatorNode | null;
  }>({
    ctx: null,
    noiseSource: null,
    oscillators: [],
    gainNode: null,
    lfo: null
  });

  // --- AI Study Smart Notepad State ---
  const [notepadText, setNotepadText] = useState("");
  const [notepadAction, setNotepadAction] = useState<"summarize" | "outlines" | "questions" | "simplify">("summarize");
  const [notepadLoading, setNotepadLoading] = useState(false);
  const [notepadResult, setNotepadResult] = useState("");

  // --- AI Library / Saved Materials State ---
  const [savedMaterials, setSavedMaterials] = useState<Array<{
    id: string;
    title: string;
    timestamp: string;
    type: "planner" | "explainer" | "flashcards" | "quiz" | "notepad";
    subject: string;
    content: any; // Markdown text or JSON array
  }>>(() => {
    const stored = localStorage.getItem("student_saved_materials");
    return stored ? JSON.parse(stored) : [];
  });

  // --- Course Form State ---
  const [newCourseName, setNewCourseName] = useState("");
  const [newCourseCredits, setNewCourseCredits] = useState(3);
  const [newCourseGrade, setNewCourseGrade] = useState<CourseGrade["grade"]>("A");

  // --- Pomodoro State ---
  const [timerMode, setTimerMode] = useState<"study" | "shortBreak" | "longBreak">("study");
  const [timeLeft, setTimeLeft] = useState(25 * 60);
  const [timerRunning, setTimerRunning] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // --- AI Study Companion State ---
  const [aiTool, setAiTool] = useState<"planner" | "explainer" | "flashcards" | "quiz">("planner");
  const [aiSubject, setAiSubject] = useState("");
  const [aiExtraInfo, setAiExtraInfo] = useState("");
  const [aiResponse, setAiResponse] = useState<string>("");
  const [aiFlashcards, setAiFlashcards] = useState<Flashcard[]>([]);
  const [aiQuiz, setAiQuiz] = useState<QuizQuestion[]>([]);
  const [aiLoading, setAiLoading] = useState(false);

  // --- Sync storage ---
  useEffect(() => {
    localStorage.setItem("student_tasks", JSON.stringify(tasks));
  }, [tasks]);

  useEffect(() => {
    localStorage.setItem("student_courses", JSON.stringify(courses));
  }, [courses]);

  useEffect(() => {
    localStorage.setItem("student_streak", streak.toString());
  }, [streak]);

  useEffect(() => {
    localStorage.setItem("student_saved_materials", JSON.stringify(savedMaterials));
  }, [savedMaterials]);

  useEffect(() => {
    localStorage.setItem("student_focus_sessions_count", focusSessionsCount.toString());
  }, [focusSessionsCount]);

  useEffect(() => {
    localStorage.setItem("student_total_focus_minutes", totalFocusMinutes.toString());
  }, [totalFocusMinutes]);

  // --- Pomodoro Mode Switch ---
  useEffect(() => {
    if (timerRunning) {
      if (timerRef.current) clearInterval(timerRef.current);
      setTimerRunning(false);
    }
    const mins = timerMode === "study" ? 25 : timerMode === "shortBreak" ? 5 : 15;
    setTimeLeft(mins * 60);
  }, [timerMode]);

  // --- Pomodoro Ticking ---
  useEffect(() => {
    if (timerRunning) {
      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev <= 1) {
            clearInterval(timerRef.current!);
            setTimerRunning(false);
            playNotificationSound();
            
            // Log stats
            const mins = timerMode === "study" ? 25 : timerMode === "shortBreak" ? 5 : 15;
            setTotalFocusMinutes(m => m + mins);
            if (timerMode === "study") {
              setFocusSessionsCount(s => s + 1);
              if (focusTask) {
                setTasks(prevTasks => prevTasks.map(t => {
                  if (t.id === focusTask) {
                    return { ...t, completed: true, status: 'done' };
                  }
                  return t;
                }));
              }
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [timerRunning, timerMode, focusTask]);

  // --- Synthesis study beep/alarm sound ---
  const playNotificationSound = () => {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(523.25, audioCtx.currentTime); // C5 note
      osc.frequency.setValueAtTime(659.25, audioCtx.currentTime + 0.15); // E5 note
      osc.frequency.setValueAtTime(783.99, audioCtx.currentTime + 0.3); // G5 note

      gainNode.gain.setValueAtTime(0.15, audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.65);

      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.7);
    } catch (e) {
      console.warn("Audio Context sound blocked or not supported:", e);
    }
  };

  // Stop any active synthesized ambient audio
  const stopAmbientSound = () => {
    const ref = ambientAudioRef.current;
    if (ref.noiseSource) {
      try { ref.noiseSource.stop(); } catch (e) {}
      ref.noiseSource = null;
    }
    if (ref.oscillators && ref.oscillators.length > 0) {
      ref.oscillators.forEach(osc => {
        try { osc.stop(); } catch (e) {}
      });
      ref.oscillators = [];
    }
    if (ref.lfo) {
      try { ref.lfo.stop(); } catch (e) {}
      ref.lfo = null;
    }
    if (ref.gainNode) {
      ref.gainNode = null;
    }
    setPlayingAmbient("none");
  };

  // Start synthesized ambient audio based on selection
  const startAmbientSound = (type: "brownian" | "celestial" | "waves") => {
    stopAmbientSound();

    try {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtxClass) return;
      
      const ctx = ambientAudioRef.current.ctx || new AudioCtxClass();
      ambientAudioRef.current.ctx = ctx;
      
      if (ctx.state === "suspended") {
        ctx.resume();
      }

      const mainGain = ctx.createGain();
      mainGain.gain.setValueAtTime(ambientVolume, ctx.currentTime);
      mainGain.connect(ctx.destination);
      ambientAudioRef.current.gainNode = mainGain;

      if (type === "brownian") {
        const bufferSize = 4 * ctx.sampleRate;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let lastOut = 0.0;
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + (0.02 * white)) / 1.02;
          lastOut = data[i];
          data[i] *= 3.5;
        }
        
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        
        const lowpass = ctx.createBiquadFilter();
        lowpass.type = "lowpass";
        lowpass.frequency.setValueAtTime(450, ctx.currentTime);

        source.connect(lowpass);
        lowpass.connect(mainGain);
        
        source.start(0);
        ambientAudioRef.current.noiseSource = source;

      } else if (type === "celestial") {
        const freqs = [130.81, 196.00, 261.63, 329.63];
        const oscillators: OscillatorNode[] = [];

        freqs.forEach((freq) => {
          const osc = ctx.createOscillator();
          const oscGain = ctx.createGain();
          
          osc.type = "sine";
          osc.frequency.setValueAtTime(freq, ctx.currentTime);
          oscGain.gain.setValueAtTime(0.08 / freqs.length, ctx.currentTime);
          
          osc.connect(oscGain);
          oscGain.connect(mainGain);
          
          osc.start(0);
          oscillators.push(osc);
        });

        ambientAudioRef.current.oscillators = oscillators;

      } else if (type === "waves") {
        const bufferSize = 2 * ctx.sampleRate;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }

        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;

        const bandpass = ctx.createBiquadFilter();
        bandpass.type = "bandpass";
        bandpass.frequency.setValueAtTime(350, ctx.currentTime);
        bandpass.Q.setValueAtTime(1.0, ctx.currentTime);

        const waveGain = ctx.createGain();
        waveGain.gain.setValueAtTime(0.15, ctx.currentTime);

        const lfo = ctx.createOscillator();
        const lfoGain = ctx.createGain();
        lfo.frequency.setValueAtTime(0.08, ctx.currentTime);
        lfoGain.gain.setValueAtTime(0.12, ctx.currentTime);
        
        lfo.connect(lfoGain);
        lfoGain.connect(waveGain.gain);

        source.connect(bandpass);
        bandpass.connect(waveGain);
        waveGain.connect(mainGain);

        source.start(0);
        lfo.start(0);

        ambientAudioRef.current.noiseSource = source;
        ambientAudioRef.current.lfo = lfo;
      }

      setPlayingAmbient(type);
    } catch (e) {
      console.error("Failed to start ambient audio:", e);
    }
  };

  const handleToggleAmbient = (type: "brownian" | "celestial" | "waves") => {
    if (playingAmbient === type) {
      stopAmbientSound();
    } else {
      startAmbientSound(type);
    }
  };

  // Adjust volume of current sound
  useEffect(() => {
    const ref = ambientAudioRef.current;
    if (ref.gainNode && ref.ctx) {
      ref.gainNode.gain.setValueAtTime(ambientVolume, ref.ctx.currentTime);
    }
  }, [ambientVolume]);

  // Cleanup ambient sounds on unmount
  useEffect(() => {
    return () => {
      const ref = ambientAudioRef.current;
      if (ref.noiseSource) {
        try { ref.noiseSource.stop(); } catch (e) {}
      }
      if (ref.oscillators) {
        ref.oscillators.forEach(osc => {
          try { osc.stop(); } catch (e) {}
        });
      }
      if (ref.lfo) {
        try { ref.lfo.stop(); } catch (e) {}
      }
    };
  }, []);

  const handleToggleTimer = () => {
    setTimerRunning(!timerRunning);
  };

  const handleResetTimer = () => {
    setTimerRunning(false);
    const mins = timerMode === "study" ? 25 : timerMode === "shortBreak" ? 5 : 15;
    setTimeLeft(mins * 60);
  };

  // --- Log study session to increment streak ---
  const handleLogStudy = () => {
    const todayStr = new Date().toLocaleDateString();
    if (lastLoggedStudy === todayStr) {
      return; // Already logged today
    }
    setStreak((prev) => prev + 1);
    setLastLoggedStudy(todayStr);
    localStorage.setItem("student_last_logged", todayStr);
    playNotificationSound();
  };

  // --- Add Task Handler ---
  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTaskTitle.trim()) return;

    const task: AcademicTask = {
      id: "task-" + Date.now(),
      title: newTaskTitle.trim(),
      startTime: startTime || "09:00",
      endTime: endTime || "10:00",
      dueDate: newTaskDate || new Date().toISOString().split("T")[0],
      completed: false,
      priority: newTaskPriority,
      category: newTaskCategory.trim() || "General",
      status: "todo"
    };

    setTasks([task, ...tasks]);
    setNewTaskTitle("");
    setStartTime("09:00");
    setEndTime("10:00");
    setNewTaskDate("");
    setNewTaskPriority("Medium");
    setNewTaskCategory("General");
  };

  const handleToggleTask = (id: string) => {
    setTasks(tasks.map(t => {
      if (t.id === id) {
        const nextCompleted = !t.completed;
        return {
          ...t,
          completed: nextCompleted,
          status: nextCompleted ? "done" : "todo"
        };
      }
      return t;
    }));
  };

  // Move task to a specific status in Kanban board
  const handleMoveTaskStatus = (id: string, nextStatus: "todo" | "in_progress" | "done") => {
    setTasks(tasks.map(t => {
      if (t.id === id) {
        return {
          ...t,
          status: nextStatus,
          completed: nextStatus === "done"
        };
      }
      return t;
    }));
  };

  const handleDeleteTask = (id: string) => {
    setTasks(tasks.filter(t => t.id !== id));
  };

  // --- Add Course Handler ---
  const handleAddCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCourseName.trim()) return;

    const course: CourseGrade = {
      id: "course-" + Date.now(),
      name: newCourseName.trim().toUpperCase(),
      credits: Number(newCourseCredits),
      grade: newCourseGrade
    };

    setCourses([...courses, course]);
    setNewCourseName("");
    setNewCourseCredits(3);
  };

  const handleDeleteCourse = (id: string) => {
    setCourses(courses.filter(c => c.id !== id));
  };

  // --- GPA calculation helper ---
  const getGradePoints = (grade: CourseGrade["grade"]): number => {
    switch (grade) {
      case "A": return 4.0;
      case "B": return 3.0;
      case "C": return 2.0;
      case "D": return 1.0;
      case "F": return 0.0;
      default: return 4.0;
    }
  };

  const calculateGPA = () => {
    if (courses.length === 0) return 0.0;
    let totalPoints = 0;
    let totalCredits = 0;
    courses.forEach(c => {
      totalPoints += getGradePoints(c.grade) * c.credits;
      totalCredits += c.credits;
    });
    return totalCredits === 0 ? 0.0 : Math.round((totalPoints / totalCredits) * 100) / 100;
  };

  const currentGPA = calculateGPA();

  // --- AI Companion Call ---
  const handleGenerateStudyMaterials = async () => {
    if (!aiSubject.trim()) return;

    setAiLoading(true);
    setAiResponse("");
    setAiFlashcards([]);
    setAiQuiz([]);

    let systemCommand = "";
    let userPrompt = "";

    if (aiTool === "planner") {
      systemCommand = "Act as an Expert Academic Advisor. Create a highly structured daily & weekly study planner for the topic. Use clean headings, timeline formatting, actionable daily goals, key active recall strategies, and study suggestions. Rely on Markdown styling for beautiful tables and lists.";
      userPrompt = `Please generate an interactive weekly Study Plan for studying: "${aiSubject}" over the next 14 days. Additional context: ${aiExtraInfo || "None"}`;
    } else if (aiTool === "explainer") {
      systemCommand = "Act as an Elite Scientific and Academic Tutor. Explain the concept in high-contrast detail, using analogies, clear breakdowns, 'Explain Like I'm 5' simple explanations, and bullet-pointed definitions of core keywords. Ensure the structure is incredibly clear using Markdown.";
      userPrompt = `Explain the following topic in depth: "${aiSubject}". Tone/Target details: ${aiExtraInfo || "Explain with great analogies and simple summaries."}`;
    } else if (aiTool === "flashcards") {
      systemCommand = "Act as an Academic Test Engineer. Output a JSON block representing 5 custom-designed active-recall Flashcards based on the topic. Return EXACTLY a JSON array with no markdown blocks outside the JSON, structured as: [ { \"question\": \"Question text here\", \"answer\": \"Answer text here\" } ]. Do not surround with backticks or raw code formatting.";
      userPrompt = `Generate 5 flashcards for: "${aiSubject}". Additional concepts: ${aiExtraInfo || "None"}`;
    } else if (aiTool === "quiz") {
      systemCommand = "Act as a College Professor. Output a JSON block representing a high-quality academic multiple choice quiz with exactly 4 questions. Return EXACTLY a JSON array structure with no code surrounds or backticks: [ { \"question\": \"Question string\", \"options\": [\"Option 0\", \"Option 1\", \"Option 2\", \"Option 3\"], \"correctIndex\": 0, \"explanation\": \"Explain why correct option is correct\" } ].";
      userPrompt = `Generate a 4-question quiz on the topic of: "${aiSubject}". Difficulty: Undergraduate or High School based on context: ${aiExtraInfo || "General basics"}`;
    }

    try {
      // Proxying to our existing /api/chat endpoint with our pre-instructed system prompt
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            { role: "user", text: `${systemCommand}\n\nTask:\n${userPrompt}` }
          ],
          personaId: "general"
        })
      });

      if (!response.ok) throw new Error("Study AI service currently busy. Please try again.");
      if (!response.body) throw new Error("Readable stream is not supported on this response.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let generatedText = "";
      let streamBuffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        streamBuffer += decoder.decode(value, { stream: true });

        let boundaryIndex = streamBuffer.indexOf("\n\n");
        while (boundaryIndex !== -1) {
          const eventBlock = streamBuffer.substring(0, boundaryIndex).trim();
          streamBuffer = streamBuffer.substring(boundaryIndex + 2);

          const lines = eventBlock.split("\n");
          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const dataStr = line.substring(6).trim();
              if (dataStr) {
                try {
                  const parsed = JSON.parse(dataStr);
                  if (parsed.error) {
                    throw new Error(parsed.error);
                  }
                  if (parsed.text !== undefined) {
                    generatedText += parsed.text;
                    if (aiTool !== "flashcards" && aiTool !== "quiz") {
                      setAiResponse(generatedText);
                    }
                  }
                } catch (err) {
                  console.error("Error parsing stream chunk:", err);
                }
              }
            }
          }
          boundaryIndex = streamBuffer.indexOf("\n\n");
        }
      }

      if (aiTool === "flashcards") {
        // Parse JSON content
        const cleaned = cleanJsonResponse(generatedText);
        const parsed = JSON.parse(cleaned) as Flashcard[];
        setAiFlashcards(parsed.map(card => ({ ...card, flipped: false })));
      } else if (aiTool === "quiz") {
        const cleaned = cleanJsonResponse(generatedText);
        const parsed = JSON.parse(cleaned) as QuizQuestion[];
        setAiQuiz(parsed.map(q => ({ ...q, selectedAnswer: null })));
      } else {
        setAiResponse(generatedText);
      }
    } catch (e) {
      console.error("AI Generation Error:", e);
      setAiResponse(`### Study Material Generated (Offline Mode)\n\nWe couldn't connect to the AI model instantly, but here is a starter plan:\n\n1. **Topic**: ${aiSubject}\n2. **Strategy**: active recall and spaced repetition for 30 minutes daily.\n3. **Recommended Resource**: Read course lectures and perform practice quizzes.\n\n*Error details: ${e instanceof Error ? e.message : "Network anomaly"}*`);
    } finally {
      setAiLoading(false);
    }
  };

  // Helper to strip markdown block ticks ```json if the model accidentally returns them
  const cleanJsonResponse = (text: string): string => {
    let clean = text.trim();
    if (clean.startsWith("```json")) {
      clean = clean.substring(7);
    } else if (clean.startsWith("```")) {
      clean = clean.substring(3);
    }
    if (clean.endsWith("```")) {
      clean = clean.slice(0, -3);
    }
    return clean.trim();
  };

  const handleSelectQuizOption = (qIndex: number, optionIndex: number) => {
    setAiQuiz(prev => prev.map((q, idx) => {
      if (idx === qIndex) {
        return { ...q, selectedAnswer: optionIndex };
      }
      return q;
    }));
  };

  const handleSaveMaterialToLibrary = (
    type: "planner" | "explainer" | "flashcards" | "quiz" | "notepad",
    subject: string,
    content: any
  ) => {
    if (!subject.trim()) return;
    const newMaterial = {
      id: "mat-" + Date.now(),
      title: `${type === "planner" ? "Study Plan" : type === "explainer" ? "Concept Breakdown" : type === "flashcards" ? "Flashcards Set" : type === "quiz" ? "Practice Quiz" : "Smart Note Summary"} - ${subject}`,
      timestamp: new Date().toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      }),
      type,
      subject,
      content
    };
    setSavedMaterials(prev => [newMaterial, ...prev]);
  };

  const handleDeleteSavedMaterial = (id: string) => {
    setSavedMaterials(prev => prev.filter(m => m.id !== id));
  };

  const handleGenerateNotepadConcept = async () => {
    if (!notepadText.trim()) return;

    setNotepadLoading(true);
    setNotepadResult("");

    let systemCommand = "";
    if (notepadAction === "summarize") {
      systemCommand = "Act as an Expert Academic Summarizer. Create a clear, highly polished, and structured bulleted summary of these student lecture notes. Highlight definitions, formulas, and key takeaways with clean, high-contrast Markdown.";
    } else if (notepadAction === "outlines") {
      systemCommand = "Act as an Elite Curriculum Designer. Generate a detailed, hierarchical study outline, syllabus breakdown, or mind-map structure based on the provided notes. Use beautiful Markdown formatting.";
    } else if (notepadAction === "questions") {
      systemCommand = "Act as a Rigorous Academic Examiner. Generate a set of 5 crucial active-recall questions with clear, detailed, expandable answers based on these notes to check comprehension.";
    } else if (notepadAction === "simplify") {
      systemCommand = "Act as an intuitive scientific tutor. Simplify the complex concepts in these notes and explain them with everyday analogies. ELI5 (Explain Like I'm 5) style.";
    }

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: [
            { role: "user", text: `${systemCommand}\n\nStudent Notes:\n${notepadText}` }
          ],
          personaId: "general"
        })
      });

      if (!response.ok) throw new Error("AI Study Desk is currently busy. Please try again.");
      if (!response.body) throw new Error("Readable stream is not supported.");

      const reader = response.body.getReader();
      const decoder = new TextDecoder("utf-8");
      let text = "";
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        let boundaryIndex = buffer.indexOf("\n\n");
        while (boundaryIndex !== -1) {
          const eventBlock = buffer.substring(0, boundaryIndex).trim();
          buffer = buffer.substring(boundaryIndex + 2);

          const lines = eventBlock.split("\n");
          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const dataStr = line.substring(6).trim();
              if (dataStr) {
                try {
                  const parsed = JSON.parse(dataStr);
                  if (parsed.error) throw new Error(parsed.error);
                  if (parsed.text !== undefined) {
                    text += parsed.text;
                    setNotepadResult(text);
                  }
                } catch (err) {}
              }
            }
          }
          boundaryIndex = buffer.indexOf("\n\n");
        }
      }
    } catch (e) {
      console.error("Notepad AI Error:", e);
      setNotepadResult(`### Study Summary (Offline Mode)\n\nWe couldn't connect to Gemini instantly. Here is a local fallback:\n\n*   **Length**: ${notepadText.split(" ").length} words parsed.\n*   **Original Excerpt**: "${notepadText.slice(0, 150)}..."\n\n*Error details: ${e instanceof Error ? e.message : "Network anomaly"}*`);
    } finally {
      setNotepadLoading(false);
    }
  };

  // Timer helpers
  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const pendingTasksCount = tasks.filter(t => !t.completed).length;
  const completedTasksCount = tasks.filter(t => t.completed).length;

  return (
    <div className="w-full h-full flex flex-col bg-[#080b13] text-slate-100 overflow-y-auto">
      {/* 1. Dedicated Upper Header Bar */}
      <div className="h-16 shrink-0 bg-[#0c101b]/60 backdrop-blur-md border-b border-[#1b223c]/40 px-6 md:px-8 flex items-center justify-between gap-4 z-30 relative">
        <div className="flex items-center gap-3">
          {onOpenSidebar && (
            <button
              onClick={onOpenSidebar}
              className={`p-2 rounded-xl text-slate-400 hover:text-slate-200 hover:bg-[#1b223c]/40 transition ${isSidebarOpen ? "md:hidden" : ""}`}
              id="btn-student-sidebar-open"
              title="Open Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h1 className="font-semibold text-xs text-slate-200">Student Workspace</h1>
              <p className="text-[9px] text-slate-500 font-mono mt-0.5">ACADEMIC HUB & UTILITIES</p>
            </div>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {lastLoggedStudy !== new Date().toLocaleDateString() ? (
            <button
              onClick={handleLogStudy}
              className="py-1.5 px-3 rounded-xl bg-amber-600 hover:bg-amber-500 active:bg-amber-700 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer shadow-lg shadow-amber-600/10 border border-amber-500/20"
              id="btn-log-study-header"
            >
              <Flame className="w-3.5 h-3.5 fill-amber-200" />
              <span className="hidden sm:inline">Log Daily Study Session</span>
              <span className="sm:hidden">Log Study</span>
            </button>
          ) : (
            <div className="py-1.5 px-3 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-300 text-xs font-semibold flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Study Logged Today</span>
              <span className="sm:hidden">Logged Today</span>
            </div>
          )}
        </div>
      </div>



      {/* Tabs navigation panel */}
      <div className="flex border-b border-[#1b223c]/60 bg-[#0c101b] sticky top-0 z-30 px-6 overflow-x-auto scrollbar-none gap-4">
        {[
          activeTab === "dashboard"
            ? { id: "dashboard", label: "Dashboard", icon: BookOpen }
            : { id: "dashboard", label: "Back", icon: ArrowLeft },
          { id: "tasks", label: "Academic Task Board", icon: Calendar, badge: pendingTasksCount > 0 ? pendingTasksCount : undefined },
          { id: "timer", label: "Deep Focus Desk", icon: Clock },
          { id: "ai-companion", label: "AI Study Assistant Desk", icon: Brain }
        ].map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`py-4 px-1.5 border-b-2 font-semibold text-xs tracking-wide cursor-pointer transition flex items-center gap-2 shrink-0 relative ${
                isActive
                  ? "border-indigo-500 text-slate-100"
                  : "border-transparent text-slate-400 hover:text-slate-200"
              }`}
              id={`tab-academic-${tab.id}`}
            >
              <Icon className={`w-4 h-4 ${isActive ? "text-indigo-400" : "text-slate-500"}`} />
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className="text-[10px] font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded-full px-1.5 py-0.2 shrink-0">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Contents */}
      <div className="flex-1 p-6 md:p-8 max-w-6xl w-full mx-auto">
        <AnimatePresence mode="wait">
          
          {/* 1. DASHBOARD VIEW */}
          {activeTab === "dashboard" && (
            <motion.div
              key="dashboard"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              {/* Stat Bento Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <button
                  onClick={() => {
                    setActiveTab("tasks");
                    setTasksSubTab("all");
                  }}
                  className="p-5 rounded-2xl bg-[#0c101b] border border-[#1b223c]/50 flex items-center gap-4 hover:border-rose-500/30 hover:bg-[#101424]/60 transition text-left cursor-pointer w-full group focus:outline-none"
                  title="View Pending Tasks"
                >
                  <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 shrink-0 group-hover:scale-105 transition">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest font-sans flex items-center gap-1.5">
                      Pending Tasks
                      <span className="text-[8px] bg-rose-500/10 text-rose-400 border border-rose-500/20 px-1 rounded uppercase tracking-normal">Open</span>
                    </span>
                    <h3 className="text-xl font-bold text-rose-300 mt-0.5">{pendingTasksCount}</h3>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setActiveTab("tasks");
                    setTasksSubTab("all");
                  }}
                  className="p-5 rounded-2xl bg-[#0c101b] border border-[#1b223c]/50 flex items-center gap-4 hover:border-emerald-500/30 hover:bg-[#101424]/60 transition text-left cursor-pointer w-full group focus:outline-none"
                  title="View Completed Tasks"
                >
                  <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 shrink-0 group-hover:scale-105 transition">
                    <CheckCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      Done This Week
                      <span className="text-[8px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-1 rounded uppercase tracking-normal">Open</span>
                    </span>
                    <h3 className="text-xl font-bold text-emerald-300 mt-0.5">{completedTasksCount}</h3>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setActiveTab("timer");
                    setTimerSubTab("pomodoro");
                  }}
                  className="p-5 rounded-2xl bg-[#0c101b] border border-[#1b223c]/50 flex items-center gap-4 hover:border-amber-500/30 hover:bg-[#101424]/60 transition text-left cursor-pointer w-full group focus:outline-none"
                  title="View Study Timer & Streak"
                >
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 shrink-0 group-hover:scale-105 transition">
                    <Flame className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest flex items-center gap-1.5">
                      Day Streak
                      <span className="text-[8px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-1 rounded uppercase tracking-normal">Open</span>
                    </span>
                    <h3 className="text-xl font-bold text-amber-300 mt-0.5">{streak} Days</h3>
                  </div>
                </button>
              </div>

              {/* Main Interactive Command Center Dashboard */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                
                {/* COLUMN 1: STUDY WORKSTATION */}
                <div className="space-y-6">
                  
                  {/* Widget 1: Interactive Tasks Module */}
                  <div className="p-6 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 flex flex-col space-y-4">
                    <div className="flex items-center justify-between border-b border-[#1b223c]/50 pb-3">
                      <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                        <Calendar className="w-4.5 h-4.5 text-indigo-400" />
                        Academic Task Board
                      </h2>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold text-slate-400 px-2 py-0.5 rounded bg-slate-900 border border-slate-800">
                          {pendingTasksCount} Pending
                        </span>
                        <button
                          onClick={() => {
                            setActiveTab("tasks");
                            setTasksSubTab("all");
                          }}
                          className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold hover:underline flex items-center transition cursor-pointer"
                        >
                          Explore &rarr;
                        </button>
                      </div>
                    </div>

                    {/* Mini Quick-Add Form */}
                    <form onSubmit={handleAddTask} className="space-y-3 bg-[#080b13] p-3.5 border border-[#1b223c]/40 rounded-xl">
                      <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Quick-Add Academic Task</p>
                      <div className="space-y-2">
                        <input
                          type="text"
                          placeholder="e.g. Solve Calculus Assignment 4"
                          value={newTaskTitle}
                          onChange={(e) => setNewTaskTitle(e.target.value)}
                          className="w-full bg-[#0a0d16] border border-[#20283f] rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                          required
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">Start Time</label>
                            <select
                              value={startTime}
                              onChange={(e) => setStartTime(e.target.value)}
                              className="w-full bg-[#0a0d16] border border-[#20283f] rounded-lg px-2 py-1 text-[11px] text-slate-200 focus:outline-none cursor-pointer"
                            >
                              {TIME_OPTIONS.map((time) => (
                                <option key={`dash-start-${time}`} value={time}>
                                  {formatTimeWithAmPm(time)}
                                </option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-[8px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">End Time</label>
                            <select
                              value={endTime}
                              onChange={(e) => setEndTime(e.target.value)}
                              className="w-full bg-[#0a0d16] border border-[#20283f] rounded-lg px-2 py-1 text-[11px] text-slate-200 focus:outline-none cursor-pointer"
                            >
                              {TIME_OPTIONS.map((time) => (
                                <option key={`dash-end-${time}`} value={time}>
                                  {formatTimeWithAmPm(time)}
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                      <button
                        type="submit"
                        className="w-full py-1.5 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold flex items-center justify-center gap-1 transition"
                      >
                        <Plus className="w-3.5 h-3.5" /> Save Task
                      </button>
                    </form>

                    {/* Compact Scrollable List */}
                    <div className="max-h-[160px] overflow-y-auto space-y-1.5 pr-1 scrollbar-thin">
                      {tasks.length === 0 ? (
                        <p className="text-center py-4 text-[11px] text-slate-500">No tasks logged yet. Create one above!</p>
                      ) : (
                        tasks.map(task => (
                          <div key={task.id} className="p-2 rounded-lg bg-[#080b13] border border-[#1b223c]/20 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <button
                                onClick={() => handleToggleTask(task.id)}
                                className="text-slate-500 hover:text-indigo-400 transition shrink-0"
                              >
                                {task.completed ? <CheckCircle className="w-4 h-4 text-emerald-400" /> : <Circle className="w-4 h-4" />}
                              </button>
                              <span className={`text-xs truncate ${task.completed ? "text-slate-500 line-through" : "text-slate-200"}`}>
                                {task.title}
                              </span>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0 font-mono text-[9px] text-slate-500">
                              <span className="bg-[#0a0d16] border border-[#1b223c]/40 px-1.5 py-0.5 rounded text-indigo-400">
                                {formatTimeWithAmPm(task.startTime)} - {formatTimeWithAmPm(task.endTime)}
                              </span>
                              <button onClick={() => setTaskToDelete(task.id)} className="text-slate-500 hover:text-rose-400 transition" title="Delete Task">
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Widget 2: Interactive Pomodoro Deep Focus Timer */}
                  <div className="p-6 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 flex flex-col space-y-4">
                    <div className="flex items-center justify-between border-b border-[#1b223c]/50 pb-3">
                      <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                        <Clock className="w-4.5 h-4.5 text-indigo-400 animate-pulse" />
                        Deep Focus Desk
                      </h2>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                          {streak} Day Streak
                        </span>
                        <button
                          onClick={() => {
                            setActiveTab("timer");
                            setTimerSubTab("pomodoro");
                          }}
                          className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold hover:underline flex items-center transition cursor-pointer"
                        >
                          Explore &rarr;
                        </button>
                      </div>
                    </div>

                    {/* Mode selector tab pills */}
                    <div className="grid grid-cols-3 gap-1 bg-[#080b13] p-1 rounded-xl border border-[#1b223c]/30">
                      {[
                        { id: "study", label: "Study Sprint" },
                        { id: "shortBreak", label: "Short Break" },
                        { id: "longBreak", label: "Long Break" }
                      ].map(m => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setTimerMode(m.id as any)}
                          className={`py-1 px-2 rounded-lg text-[10px] font-bold text-center transition cursor-pointer ${
                            timerMode === m.id
                              ? "bg-indigo-600 text-white"
                              : "text-slate-400 hover:text-slate-200 hover:bg-[#0c101b]"
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>

                    {/* Clock timer readout */}
                    <div className="text-center py-5 bg-gradient-to-b from-[#0e1222] to-[#080b13] rounded-2xl border border-[#1b223c]/30 flex flex-col justify-center">
                      <span className="text-4xl font-mono font-bold tracking-tight text-indigo-300">
                        {formatTime(timeLeft)}
                      </span>
                      <p className="text-[9px] text-slate-500 uppercase mt-1 tracking-widest font-semibold">
                        {timerMode === "study" ? "Deep Focus Period" : "Rest & Recover"}
                      </p>
                    </div>

                    {/* Action buttons */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={handleToggleTimer}
                        className={`py-2 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer shadow-md ${
                          timerRunning
                            ? "bg-amber-600/10 border border-amber-500/20 text-amber-400 hover:bg-amber-600/20"
                            : "bg-indigo-600 hover:bg-indigo-500 text-white shadow-indigo-600/10"
                        }`}
                      >
                        {timerRunning ? (
                          <>
                            <Pause className="w-3.5 h-3.5" /> Pause
                          </>
                        ) : (
                          <>
                            <Play className="w-3.5 h-3.5 fill-current" /> Start Focus
                          </>
                        )}
                      </button>
                      <button
                        onClick={handleResetTimer}
                        className="py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" /> Reset
                      </button>
                    </div>

                    {/* Logging study log streak builder */}
                    {lastLoggedStudy !== new Date().toLocaleDateString() ? (
                      <button
                        onClick={handleLogStudy}
                        className="w-full py-2.5 px-4 rounded-xl bg-amber-600 hover:bg-amber-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition shadow-lg shadow-amber-600/15"
                      >
                        <Flame className="w-4 h-4 fill-amber-200 text-amber-100 animate-bounce" /> Log Today's Study & Keep Streak Alive
                      </button>
                    ) : (
                      <div className="py-2.5 px-4 rounded-xl bg-emerald-950/20 border border-emerald-500/20 text-emerald-400 text-xs font-semibold flex items-center justify-center gap-2 text-center">
                        <Check className="w-4 h-4" /> Today's Study is Logged successfully!
                      </div>
                    )}
                  </div>

                </div>

                {/* COLUMN 2: ACADEMIC & AI DESK */}
                <div className="space-y-6">
                  
                  {/* Widget 4: Interactive AI Study Assistant */}
                  <div className="p-6 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 flex flex-col space-y-4">
                    <div className="flex items-center justify-between border-b border-[#1b223c]/50 pb-3">
                      <h2 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                        <Brain className="w-4.5 h-4.5 text-indigo-400" />
                        AI Study Assistant Desk
                      </h2>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono font-bold text-indigo-300 bg-indigo-500/10 px-2 py-0.5 rounded border border-indigo-500/20">
                          Gemini AI
                        </span>
                        <button
                          onClick={() => {
                            setActiveTab("ai-companion");
                          }}
                          className="text-[10px] text-indigo-400 hover:text-indigo-300 font-semibold hover:underline flex items-center transition cursor-pointer"
                        >
                          Explore &rarr;
                        </button>
                      </div>
                    </div>

                    {/* AI tool tabs */}
                    <div className="grid grid-cols-4 gap-1 bg-[#080b13] p-1 rounded-xl border border-[#1b223c]/30">
                      {[
                        { id: "planner", label: "Planner" },
                        { id: "explainer", label: "Explain" },
                        { id: "flashcards", label: "Flashcards" },
                        { id: "quiz", label: "Quiz" }
                      ].map(tool => (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => setAiTool(tool.id as any)}
                          className={`py-1 px-1 rounded text-[10px] font-bold text-center transition cursor-pointer ${
                            aiTool === tool.id
                              ? "bg-indigo-600 text-white"
                              : "text-slate-400 hover:text-slate-200 hover:bg-[#0c101b]"
                          }`}
                        >
                          {tool.label}
                        </button>
                      ))}
                    </div>

                    {/* Topic details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <div className="space-y-1">
                        <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block">Topic / Subject</label>
                        <input
                          type="text"
                          placeholder="e.g. Photosynthesis"
                          value={aiSubject}
                          onChange={(e) => setAiSubject(e.target.value)}
                          className="w-full bg-[#0a0d16] border border-[#20283f] rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[8px] font-bold text-slate-400 uppercase tracking-widest block">Extra Detail (Optional)</label>
                        <input
                          type="text"
                          placeholder="e.g. Include bullet points"
                          value={aiExtraInfo}
                          onChange={(e) => setAiExtraInfo(e.target.value)}
                          className="w-full bg-[#0a0d16] border border-[#20283f] rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                        />
                      </div>
                    </div>

                    <button
                      onClick={handleGenerateStudyMaterials}
                      disabled={aiLoading || !aiSubject.trim()}
                      className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 disabled:opacity-50 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                    >
                      {aiLoading ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" /> Compiling...
                        </>
                      ) : (
                        <>
                          <Sparkles className="w-3.5 h-3.5" /> Generate with Gemini
                        </>
                      )}
                    </button>

                    {/* Result preview / log */}
                    <div className="bg-[#080b13] rounded-xl p-3 border border-[#1b223c]/40 overflow-y-auto max-h-[110px] scrollbar-thin">
                      {aiLoading ? (
                        <div className="h-full flex flex-col items-center justify-center py-2 text-xs text-slate-500">
                          <Loader2 className="w-4 h-4 animate-spin text-indigo-400 mb-1" />
                          Consulting AI Study Assistant Desk...
                        </div>
                      ) : aiResponse || aiFlashcards.length > 0 || aiQuiz.length > 0 ? (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="text-[9px] font-bold uppercase text-indigo-400">Response Ready!</span>
                            <button
                              onClick={() => setActiveTab("ai-companion")}
                              className="text-[9px] text-slate-400 hover:text-indigo-300 underline font-semibold"
                            >
                              Explore in Dedicated Tab &rarr;
                            </button>
                          </div>
                          <p className="text-[10px] text-slate-300 line-clamp-3 leading-relaxed">
                            {aiTool === "flashcards"
                              ? `Successfully generated ${aiFlashcards.length} flashcards. Click 'Explore in Dedicated Tab' to review them!`
                              : aiTool === "quiz"
                              ? `Successfully generated ${aiQuiz.length} interactive quiz questions. Click 'Explore in Dedicated Tab' to begin the test!`
                              : aiResponse.replace(/[#*`]/g, "").substring(0, 180) + "..."}
                          </p>
                        </div>
                      ) : (
                        <div className="h-full flex flex-col items-center justify-center py-1 text-center">
                          <Brain className="w-4 h-4 text-slate-600 mb-1" />
                          <p className="text-[9px] text-slate-500">No generated materials. Select tool, add topic, and click button above.</p>
                        </div>
                      )}
                    </div>
                  </div>

                </div>

              </div>

              {/* Central Study Tip Alert */}
              <div className="p-6 rounded-2xl bg-gradient-to-r from-indigo-950/20 to-slate-900/30 border border-indigo-500/20">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-indigo-500/10 text-indigo-400 shrink-0">
                    <Lightbulb className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-indigo-300 uppercase tracking-wider">
                      Study Tip of the Day: The Feynman Technique
                    </h3>
                    <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                      To understand any academic concept perfectly: try explaining it using simple terms to someone who is unfamiliar with the subject. Identify gaps in your knowledge and review the materials. Try asking the <strong className="text-slate-300 font-semibold cursor-pointer underline" onClick={() => setActiveTab("ai-companion")}>AI Study Assistant Desk</strong> above using the "Explain" tool!
                    </p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}

          {/* 2. ACADEMIC TASK BOARD VIEW */}
          {activeTab === "tasks" && (
            <motion.div
              key="tasks"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Back Button */}
              <div className="flex items-center">
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className="py-1.5 px-3 rounded-xl bg-[#0c101b] hover:bg-indigo-600 hover:text-white text-indigo-400 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer border border-[#1b223c]/60"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              </div>

              {(() => {
                const total = tasks.length;
                const completed = tasks.filter(t => t.completed).length;
                const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
                return (
                  <div className="p-5 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="space-y-1">
                        <h3 className="text-xs font-bold text-slate-200 uppercase tracking-widest flex items-center gap-2">
                          <CheckCircle className="w-4 h-4 text-emerald-400" />
                          Academic Task Progress
                        </h3>
                        <p className="text-[11px] text-slate-400">
                          Keep your assignments in check. Maintain a high completion rate!
                        </p>
                      </div>
                      <div className="text-right">
                        <span className="text-sm font-extrabold text-indigo-400 font-mono">{percent}%</span>
                        <p className="text-[10px] text-slate-500 font-mono mt-0.5">{completed} of {total} completed</p>
                      </div>
                    </div>

                    <div className="w-full bg-[#080b13] rounded-full h-2.5 overflow-hidden border border-[#1b223c]/40">
                      <motion.div
                        className="bg-gradient-to-r from-indigo-500 to-emerald-500 h-full rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${percent}%` }}
                        transition={{ duration: 0.5, ease: "easeOut" }}
                      />
                    </div>
                  </div>
                );
              })()}

              {/* Inner Sub-tab navigation */}
              <div className="flex border-b border-[#1b223c]/40 bg-[#0c101b]/80 p-1 rounded-xl gap-2 w-fit">
                {[
                  { id: "all", label: "All Tasks Grid" },
                  { id: "kanban", label: "Kanban Board Desk" },
                  { id: "matrix", label: "Eisenhower Matrix" }
                ].map((sTab) => (
                  <button
                    key={sTab.id}
                    onClick={() => setTasksSubTab(sTab.id as any)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                      tasksSubTab === sTab.id
                        ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 font-bold"
                        : "text-slate-400 hover:text-slate-200 border border-transparent"
                    }`}
                  >
                    {sTab.label}
                  </button>
                ))}
              </div>

              {/* Task Form Block */}
              <form onSubmit={handleAddTask} className="p-6 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="space-y-1 md:col-span-2">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Task Title / Assignment Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Write Literature Review Essay"
                    value={newTaskTitle}
                    onChange={(e) => setNewTaskTitle(e.target.value)}
                    className="w-full bg-[#0a0d16] border border-[#20283f] rounded-xl px-4 py-2.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                    required
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Start Time
                  </label>
                  <select
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full bg-[#0a0d16] border border-[#20283f] rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition cursor-pointer"
                  >
                    {TIME_OPTIONS.map((time) => (
                      <option key={`start-${time}`} value={time}>
                        {formatTimeWithAmPm(time)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    End Time
                  </label>
                  <select
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full bg-[#0a0d16] border border-[#20283f] rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition cursor-pointer"
                  >
                    {TIME_OPTIONS.map((time) => (
                      <option key={`end-${time}`} value={time}>
                        {formatTimeWithAmPm(time)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Due Date
                  </label>
                  <input
                    type="date"
                    value={newTaskDate}
                    onChange={(e) => setNewTaskDate(e.target.value)}
                    className="w-full bg-[#0a0d16] border border-[#20283f] rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition cursor-pointer"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Priority Level
                  </label>
                  <select
                    value={newTaskPriority}
                    onChange={(e) => setNewTaskPriority(e.target.value as any)}
                    className="w-full bg-[#0a0d16] border border-[#20283f] rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition cursor-pointer"
                  >
                    <option value="High">🔴 High Priority</option>
                    <option value="Medium">🟡 Medium Priority</option>
                    <option value="Low">🟢 Low Priority</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                    Course / Category
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. MATH 101, CS 202, General"
                    value={newTaskCategory}
                    onChange={(e) => setNewTaskCategory(e.target.value)}
                    className="w-full bg-[#0a0d16] border border-[#20283f] rounded-xl px-4 py-2.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                  />
                </div>

                <div className="flex items-end justify-end pb-0.5">
                  <button
                    type="submit"
                    className="py-2.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-1.5 transition cursor-pointer border border-indigo-500/20 shadow-lg shadow-indigo-600/10 w-full"
                    id="btn-add-task"
                  >
                    <Plus className="w-4 h-4" /> Add Academic Task
                  </button>
                </div>
              </form>

              {/* Sub-tab Rendering */}
              {tasksSubTab === "all" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {/* 1. Pending Column */}
                  <div className="p-6 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60">
                    <h2 className="text-xs font-bold text-slate-300 uppercase tracking-widest border-b border-[#1b223c]/40 pb-3 mb-4 flex items-center justify-between">
                      <span>Pending Tasks ({pendingTasksCount})</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                    </h2>

                    <div className="space-y-2">
                      {tasks.filter(t => !t.completed).length === 0 ? (
                        <div className="text-center py-12 text-xs text-slate-500">
                          No outstanding deadlines. Great job staying ahead!
                        </div>
                      ) : (
                        tasks.filter(t => !t.completed).map(task => {
                          const isHigh = task.priority === "High";
                          const isLow = task.priority === "Low";
                          const pColor = isHigh ? "text-rose-400 bg-rose-400/10 border-rose-500/20" : isLow ? "text-emerald-400 bg-emerald-400/10 border-emerald-500/20" : "text-amber-400 bg-amber-400/10 border-amber-500/20";
                          
                          return (
                            <div
                              key={task.id}
                              className="p-4 rounded-xl bg-[#080b13] border border-[#1b223c]/40 flex items-center justify-between gap-3 group transition hover:border-[#1b223c]"
                            >
                              <div className="flex items-center gap-3">
                                <button
                                  onClick={() => handleToggleTask(task.id)}
                                  className="text-slate-500 hover:text-indigo-400 transition"
                                >
                                  <Circle className="w-5 h-5" />
                                </button>
                                <div>
                                  <div className="flex items-center gap-1.5 flex-wrap">
                                    <p className="text-xs font-semibold text-slate-200">{task.title}</p>
                                    <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${pColor}`}>
                                      {task.priority || "Medium"}
                                    </span>
                                    <span className="text-[9px] font-semibold text-indigo-400 bg-indigo-500/5 px-1.5 py-0.5 rounded border border-indigo-500/10 font-mono">
                                      {task.category || "General"}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-2 mt-1.5">
                                    <span className="text-[9px] font-bold text-slate-400 flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#0a0d16] border border-[#1b223c]/40 font-mono">
                                      <Clock className="w-2.5 h-2.5 text-indigo-400" />
                                      {formatTimeWithAmPm(task.startTime)} - {formatTimeWithAmPm(task.endTime)}
                                    </span>
                                  </div>
                                </div>
                              </div>

                              <div className="flex items-center gap-3">
                                <span className="text-[10px] text-slate-400 font-mono">
                                  {task.dueDate}
                                </span>
                                <button
                                  onClick={() => setTaskToDelete(task.id)}
                                  className="p-1 rounded text-slate-600 hover:text-red-400 hover:bg-slate-800/40 transition md:opacity-0 group-hover:opacity-100"
                                  title="Delete Task"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* 2. Completed Column */}
                  <div className="p-6 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60">
                    <h2 className="text-xs font-bold text-slate-300 uppercase tracking-widest border-b border-[#1b223c]/40 pb-3 mb-4 flex items-center justify-between">
                      <span>Completed ({completedTasksCount})</span>
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    </h2>

                    <div className="space-y-2">
                      {tasks.filter(t => t.completed).length === 0 ? (
                        <div className="text-center py-12 text-xs text-slate-500">
                          Check off tasks to archive them here.
                        </div>
                      ) : (
                        tasks.filter(t => t.completed).map(task => (
                          <div
                            key={task.id}
                            className="p-4 rounded-xl bg-[#080b13]/60 border border-[#1b223c]/20 flex items-center justify-between gap-3 group opacity-70"
                          >
                            <div className="flex items-center gap-3">
                              <button
                                onClick={() => handleToggleTask(task.id)}
                                className="text-emerald-500 hover:text-indigo-400 transition"
                              >
                                <CheckCircle className="w-5 h-5" />
                              </button>
                              <div>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <p className="text-xs font-semibold text-slate-400 line-through">{task.title}</p>
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded border border-[#1b223c]/10 text-slate-500 bg-slate-900">
                                    {task.category || "General"}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2 mt-1.5">
                                  <span className="text-[9px] font-bold text-slate-500 flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800 font-mono">
                                    <Clock className="w-2.5 h-2.5 text-slate-600" />
                                    {formatTimeWithAmPm(task.startTime)} - {formatTimeWithAmPm(task.endTime)}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <button
                              onClick={() => setTaskToDelete(task.id)}
                              className="p-1 rounded text-slate-600 hover:text-red-400 hover:bg-slate-800/40 transition md:opacity-0 group-hover:opacity-100"
                              title="Delete Task"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {tasksSubTab === "kanban" && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* To Do Column */}
                  <div className="p-5 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 flex flex-col min-h-[350px]">
                    <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#1b223c]/40">
                      <span className="text-xs font-bold text-rose-300 uppercase tracking-widest flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-500" /> To Do
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 font-bold bg-[#080b13] px-2 py-0.5 rounded-lg">
                        {tasks.filter(t => !t.completed && (t.status === "todo" || !t.status)).length}
                      </span>
                    </div>

                    <div className="space-y-3 flex-1 overflow-y-auto">
                      {tasks.filter(t => !t.completed && (t.status === "todo" || !t.status)).length === 0 ? (
                        <div className="text-center py-12 text-[11px] text-slate-600">No tasks waiting.</div>
                      ) : (
                        tasks.filter(t => !t.completed && (t.status === "todo" || !t.status)).map(task => {
                          const isHigh = task.priority === "High";
                          return (
                            <div key={task.id} className="p-3.5 rounded-xl bg-[#080b13] border border-[#1b223c]/40 space-y-3 hover:border-indigo-500/40 transition">
                              <div className="flex items-start gap-2.5">
                                <button
                                  onClick={() => handleToggleTask(task.id)}
                                  className="text-slate-500 hover:text-indigo-400 transition mt-0.5 shrink-0"
                                  title="Mark as completed"
                                >
                                  <Circle className="w-4 h-4" />
                                </button>
                                <div className="min-w-0 flex-1">
                                  <span className={`text-[8px] font-extrabold tracking-wider uppercase px-1.5 py-0.5 rounded ${isHigh ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" : "bg-slate-800 text-slate-400"}`}>
                                    {task.priority || "Medium"}
                                  </span>
                                  <h4 className="text-xs font-bold text-slate-200 mt-1.5">{task.title}</h4>
                                  <p className="text-[9px] font-semibold text-slate-500 mt-1 font-mono">{task.category || "General"}</p>
                                </div>
                              </div>
                              <div className="flex items-center justify-between border-t border-[#1b223c]/30 pt-2.5">
                                <span className="text-[9px] font-medium text-slate-400">{task.dueDate}</span>
                                <button
                                  onClick={() => handleMoveTaskStatus(task.id, "in_progress")}
                                  className="text-[10px] font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-0.5 transition"
                                >
                                  In Progress →
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* In Progress Column */}
                  <div className="p-5 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 flex flex-col min-h-[350px]">
                    <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#1b223c]/40">
                      <span className="text-xs font-bold text-amber-300 uppercase tracking-widest flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-amber-500" /> In Progress
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 font-bold bg-[#080b13] px-2 py-0.5 rounded-lg">
                        {tasks.filter(t => !t.completed && t.status === "in_progress").length}
                      </span>
                    </div>

                    <div className="space-y-3 flex-1 overflow-y-auto">
                      {tasks.filter(t => !t.completed && t.status === "in_progress").length === 0 ? (
                        <div className="text-center py-12 text-[11px] text-slate-600">No active work in progress.</div>
                      ) : (
                        tasks.filter(t => !t.completed && t.status === "in_progress").map(task => {
                          const isHigh = task.priority === "High";
                          return (
                            <div key={task.id} className="p-3.5 rounded-xl bg-[#080b13] border border-amber-500/20 space-y-3 hover:border-indigo-500/40 transition">
                              <div className="flex items-start gap-2.5">
                                <button
                                  onClick={() => handleToggleTask(task.id)}
                                  className="text-slate-500 hover:text-indigo-400 transition mt-0.5 shrink-0"
                                  title="Mark as completed"
                                >
                                  <Circle className="w-4 h-4" />
                                </button>
                                <div className="min-w-0 flex-1">
                                  <span className={`text-[8px] font-extrabold tracking-wider uppercase px-1.5 py-0.5 rounded ${isHigh ? "bg-rose-500/10 text-rose-400 border border-rose-500/20" : "bg-slate-800 text-slate-400"}`}>
                                    {task.priority || "Medium"}
                                  </span>
                                  <h4 className="text-xs font-bold text-slate-200 mt-1.5">{task.title}</h4>
                                  <p className="text-[9px] font-semibold text-slate-500 mt-1 font-mono">{task.category || "General"}</p>
                                </div>
                              </div>
                              <div className="flex items-center justify-between border-t border-[#1b223c]/30 pt-2.5">
                                <button
                                  onClick={() => handleMoveTaskStatus(task.id, "todo")}
                                  className="text-[10px] font-semibold text-slate-500 hover:text-slate-400"
                                >
                                  ← To Do
                                </button>
                                <button
                                  onClick={() => handleMoveTaskStatus(task.id, "done")}
                                  className="text-[10px] font-semibold text-emerald-400 hover:text-emerald-300 flex items-center gap-0.5"
                                >
                                  Complete ✓
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>

                  {/* Done Column */}
                  <div className="p-5 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 flex flex-col min-h-[350px]">
                    <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#1b223c]/40">
                      <span className="text-xs font-bold text-emerald-300 uppercase tracking-widest flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-emerald-500" /> Done
                      </span>
                      <span className="text-[10px] font-mono text-slate-500 font-bold bg-[#080b13] px-2 py-0.5 rounded-lg">
                        {tasks.filter(t => t.completed || t.status === "done").length}
                      </span>
                    </div>

                    <div className="space-y-3 flex-1 overflow-y-auto">
                      {tasks.filter(t => t.completed || t.status === "done").length === 0 ? (
                        <div className="text-center py-12 text-[11px] text-slate-600">No completed tasks yet.</div>
                      ) : (
                        tasks.filter(t => t.completed || t.status === "done").map(task => (
                          <div key={task.id} className="p-3.5 rounded-xl bg-[#080b13]/40 border border-emerald-500/10 opacity-70 space-y-3">
                            <div className="flex items-start gap-2.5">
                              <button
                                onClick={() => handleToggleTask(task.id)}
                                className="text-emerald-500 hover:text-indigo-400 transition mt-0.5 shrink-0"
                                title="Mark as incomplete"
                              >
                                <CheckCircle className="w-4 h-4" />
                              </button>
                              <div className="min-w-0 flex-1">
                                <h4 className="text-xs font-bold text-slate-400 line-through">{task.title}</h4>
                                <p className="text-[9px] font-semibold text-slate-600 font-mono mt-1">{task.category || "General"}</p>
                              </div>
                            </div>
                            <div className="flex items-center justify-between border-t border-[#1b223c]/20 pt-2.5">
                              <button
                                onClick={() => handleMoveTaskStatus(task.id, "in_progress")}
                                className="text-[10px] font-semibold text-slate-500 hover:text-slate-400"
                              >
                                ← Resume
                              </button>
                              <span className="text-[9px] text-emerald-500 font-bold">Done ✓</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {tasksSubTab === "matrix" && (
                <div className="space-y-4">
                  <div className="p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/10 text-xs text-slate-400 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
                    <p>The **Eisenhower Matrix** maps your academic tasks based on urgency and importance. High priority tasks due soon are cataloged as Critical (Urgent & Important).</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Q1: Urgent & Important */}
                    <div className="p-5 rounded-2xl bg-[#0c101b] border border-rose-500/20">
                      <div className="flex items-center justify-between border-b border-rose-500/10 pb-3 mb-4">
                        <span className="text-xs font-bold text-rose-400 uppercase tracking-widest">
                          🔴 Q1: Urgent & Important
                        </span>
                        <span className="text-[10px] bg-rose-500/10 text-rose-400 border border-rose-500/20 px-2 py-0.5 rounded font-mono font-bold">Critical</span>
                      </div>
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {tasks.filter(t => !t.completed && t.priority === "High").map(task => (
                          <div key={task.id} className="p-3 rounded-xl bg-[#080b13] border border-rose-500/10 flex items-center gap-2.5 transition group">
                            <button
                              onClick={() => handleToggleTask(task.id)}
                              className="text-slate-500 hover:text-indigo-400 transition shrink-0"
                              title="Mark as completed"
                            >
                              <Circle className="w-4 h-4" />
                            </button>
                            <span className="text-xs text-slate-200 font-medium truncate flex-1">{task.title}</span>
                          </div>
                        ))}
                        {tasks.filter(t => !t.completed && t.priority === "High").length === 0 && (
                          <p className="text-[11px] text-slate-600 text-center py-6">No critical urgent tasks.</p>
                        )}
                      </div>
                    </div>

                    {/* Q2: Important, Not Urgent */}
                    <div className="p-5 rounded-2xl bg-[#0c101b] border border-indigo-500/20">
                      <div className="flex items-center justify-between border-b border-indigo-500/10 pb-3 mb-4">
                        <span className="text-xs font-bold text-indigo-400 uppercase tracking-widest">
                          🟡 Q2: Important, Not Urgent
                        </span>
                        <span className="text-[10px] bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 px-2 py-0.5 rounded font-mono font-bold">Schedule</span>
                      </div>
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {tasks.filter(t => !t.completed && t.priority === "Medium").map(task => (
                          <div key={task.id} className="p-3 rounded-xl bg-[#080b13] border border-indigo-500/10 flex items-center gap-2.5 transition group">
                            <button
                              onClick={() => handleToggleTask(task.id)}
                              className="text-slate-500 hover:text-indigo-400 transition shrink-0"
                              title="Mark as completed"
                            >
                              <Circle className="w-4 h-4" />
                            </button>
                            <span className="text-xs text-slate-200 font-medium truncate flex-1">{task.title}</span>
                          </div>
                        ))}
                        {tasks.filter(t => !t.completed && t.priority === "Medium").length === 0 && (
                          <p className="text-[11px] text-slate-600 text-center py-6">No scheduling items.</p>
                        )}
                      </div>
                    </div>

                    {/* Q3: Urgent, Not Important */}
                    <div className="p-5 rounded-2xl bg-[#0c101b] border border-amber-500/20">
                      <div className="flex items-center justify-between border-b border-amber-500/10 pb-3 mb-4">
                        <span className="text-xs font-bold text-amber-400 uppercase tracking-widest">
                          🔵 Q3: Urgent, Not Important
                        </span>
                        <span className="text-[10px] bg-amber-500/10 text-amber-400 border border-amber-500/20 px-2 py-0.5 rounded font-mono font-bold">Delegate</span>
                      </div>
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {tasks.filter(t => !t.completed && t.priority === "Low" && !t.dueDate).map(task => (
                          <div key={task.id} className="p-3 rounded-xl bg-[#080b13] border border-amber-500/10 flex items-center gap-2.5 transition group">
                            <button
                              onClick={() => handleToggleTask(task.id)}
                              className="text-slate-500 hover:text-indigo-400 transition shrink-0"
                              title="Mark as completed"
                            >
                              <Circle className="w-4 h-4" />
                            </button>
                            <span className="text-xs text-slate-200 font-medium truncate flex-1">{task.title}</span>
                          </div>
                        ))}
                        {/* If low priority but has date, fallback or show general Low */}
                        {tasks.filter(t => !t.completed && t.priority === "Low").map(task => (
                          <div key={task.id} className="p-3 rounded-xl bg-[#080b13] border border-amber-500/10 flex items-center gap-2.5 transition group">
                            <button
                              onClick={() => handleToggleTask(task.id)}
                              className="text-slate-500 hover:text-indigo-400 transition shrink-0"
                              title="Mark as completed"
                            >
                              <Circle className="w-4 h-4" />
                            </button>
                            <span className="text-xs text-slate-200 font-medium truncate flex-1">{task.title}</span>
                          </div>
                        ))}
                        {tasks.filter(t => !t.completed && t.priority === "Low").length === 0 && (
                          <p className="text-[11px] text-slate-600 text-center py-6">No delegate-level tasks.</p>
                        )}
                      </div>
                    </div>

                    {/* Q4: Not Urgent & Not Important */}
                    <div className="p-5 rounded-2xl bg-[#0c101b] border border-emerald-500/20">
                      <div className="flex items-center justify-between border-b border-[#1b223c]/20 pb-3 mb-4">
                        <span className="text-xs font-bold text-emerald-400 uppercase tracking-widest">
                          🟢 Q4: Not Urgent & Not Important
                        </span>
                        <span className="text-[10px] bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 px-2 py-0.5 rounded font-mono font-bold">Eliminate</span>
                      </div>
                      <div className="space-y-2 max-h-64 overflow-y-auto">
                        {tasks.filter(t => t.completed).slice(0, 5).map(task => (
                          <div key={task.id} className="p-3 rounded-xl bg-[#080b13]/40 border border-[#1b223c]/20 opacity-70 flex items-center gap-2.5 transition group">
                            <button
                              onClick={() => handleToggleTask(task.id)}
                              className="text-emerald-500 hover:text-rose-400 transition shrink-0"
                              title="Mark as incomplete"
                            >
                              <CheckCircle className="w-4 h-4" />
                            </button>
                            <span className="text-xs text-slate-400 line-through truncate flex-1">{task.title}</span>
                          </div>
                        ))}
                        {tasks.filter(t => t.completed).length === 0 && (
                          <p className="text-[11px] text-slate-600 text-center py-6">No archived items yet.</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          )}

          {/* 4. DEEP FOCUS DESK VIEW */}
          {activeTab === "timer" && (
            <motion.div
              key="timer"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Back Button */}
              <div className="flex items-center">
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className="py-1.5 px-3 rounded-xl bg-[#0c101b] hover:bg-indigo-600 hover:text-white text-indigo-400 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer border border-[#1b223c]/60"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              </div>

              {/* Inner Sub-tab navigation */}
              <div className="flex border-b border-[#1b223c]/40 bg-[#0c101b]/80 p-1 rounded-xl gap-2 w-fit">
                {[
                  { id: "pomodoro", label: "Pomodoro Focus Clock" },
                  { id: "soundscapes", label: "Binaural Soundscapes" },
                  { id: "insights", label: "Focus Insights" }
                ].map((sTab) => (
                  <button
                    key={sTab.id}
                    onClick={() => setTimerSubTab(sTab.id as any)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                      timerSubTab === sTab.id
                        ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 font-bold"
                        : "text-slate-400 hover:text-slate-200 border border-transparent"
                    }`}
                  >
                    {sTab.label}
                  </button>
                ))}
              </div>

              {timerSubTab === "pomodoro" && (
                <div className="max-w-md mx-auto text-center space-y-8 py-4">
                  {/* Mode toggles */}
                  <div className="flex bg-[#0c101b] border border-[#1b223c]/60 p-1.5 rounded-2xl mx-auto w-fit">
                    {[
                      { id: "study", label: "Focus Work", mins: 25 },
                      { id: "shortBreak", label: "Short Break", mins: 5 },
                      { id: "longBreak", label: "Long Break", mins: 15 }
                    ].map(mode => (
                      <button
                        key={mode.id}
                        onClick={() => setTimerMode(mode.id as any)}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer transition ${
                          timerMode === mode.id
                            ? "bg-indigo-600 text-white shadow-md"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {mode.label}
                      </button>
                    ))}
                  </div>

                  {/* Task Linker */}
                  <div className="space-y-1.5 text-left max-w-xs mx-auto">
                    <label className="text-[9px] font-bold text-slate-400 uppercase tracking-widest block text-center">
                      Task Linked to Focus Session
                    </label>
                    <select
                      value={focusTask}
                      onChange={(e) => setFocusTask(e.target.value)}
                      className="w-full bg-[#0a0d16] border border-[#20283f] rounded-xl px-4 py-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition cursor-pointer"
                    >
                      <option value="">-- No linked task --</option>
                      {tasks.filter(t => !t.completed).map(t => (
                        <option key={t.id} value={t.id}>
                          {t.title} ({t.category || "General"})
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Timer Visual Countdown (Elegant circular ring) */}
                  <div className="relative w-60 h-60 mx-auto flex items-center justify-center">
                    {/* SVG Radial Progress Ring */}
                    <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                      <circle
                        cx="120"
                        cy="120"
                        r="105"
                        className="stroke-slate-900 fill-none"
                        strokeWidth="6"
                      />
                      <circle
                        cx="120"
                        cy="120"
                        r="105"
                        className="stroke-indigo-600 fill-none transition-all duration-1000"
                        strokeWidth="6"
                        strokeDasharray={660}
                        strokeDashoffset={
                          660 - (660 * timeLeft) / ((timerMode === "study" ? 25 : timerMode === "shortBreak" ? 5 : 15) * 60)
                        }
                      />
                    </svg>

                    {/* Clock String */}
                    <div className="relative text-center z-10">
                      <span className="text-4xl font-mono font-bold tracking-wider text-slate-100">
                        {formatTime(timeLeft)}
                      </span>
                      <p className="text-[10px] text-slate-500 uppercase font-bold tracking-widest mt-1.5 flex items-center justify-center gap-1">
                        <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                        {timerMode === "study" ? "Deep Focus Time" : "Relax Period"}
                      </p>
                    </div>
                  </div>

                  {/* Control Buttons */}
                  <div className="flex items-center justify-center gap-4">
                    <button
                      onClick={handleResetTimer}
                      className="p-3.5 rounded-full bg-slate-900 border border-slate-800 hover:bg-slate-800 text-slate-400 hover:text-slate-200 transition cursor-pointer"
                      title="Reset Timer"
                    >
                      <RotateCcw className="w-5 h-5" />
                    </button>

                    <button
                      onClick={handleToggleTimer}
                      className={`p-5 rounded-full text-white transition cursor-pointer shadow-lg ${
                        timerRunning
                          ? "bg-amber-600 hover:bg-amber-500 shadow-amber-600/10"
                          : "bg-indigo-600 hover:bg-indigo-500 shadow-indigo-600/10"
                      }`}
                      id="btn-toggle-timer"
                    >
                      {timerRunning ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 fill-white" />}
                    </button>
                  </div>

                  {/* Helper card */}
                  <div className="p-5 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 max-w-sm mx-auto text-xs text-slate-400 leading-relaxed text-left flex gap-3">
                    <HelpCircle className="w-5 h-5 text-indigo-400 shrink-0 mt-0.5" />
                    <p>
                      To maximize focus: study completely offline or with zero browser tabs for 25 minutes, then give your brain exactly 5 minutes of rest before diving back in.
                    </p>
                  </div>
                </div>
              )}

              {timerSubTab === "soundscapes" && (
                <div className="space-y-6 max-w-xl mx-auto py-4">
                  <div className="p-4 rounded-xl bg-indigo-500/5 border border-indigo-500/10 text-xs text-slate-400 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" />
                    <p>Our **Binaural soundscape synthesis engine** models real waterfall brownian noise, major-chord deep space drone waves, or shoreline surf. Synthesized live on your machine with no download required.</p>
                  </div>

                  {/* Active Sound Indicator */}
                  <div className="p-6 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 flex flex-col md:flex-row items-center justify-between gap-6">
                    <div className="space-y-1 text-center md:text-left">
                      <span className="text-[9px] font-extrabold tracking-wider uppercase bg-indigo-600/10 text-indigo-400 px-2 py-0.5 rounded border border-indigo-500/20">Synthesizer Live</span>
                      <h3 className="text-sm font-bold text-slate-200 mt-2">
                        {playingAmbient === "none" ? "Ambient Audio Muted" : `Now Synthesizing: ${playingAmbient === "brownian" ? "Brownian Waterfall" : playingAmbient === "celestial" ? "Celestial Space Drone" : " shoreline Waves"}`}
                      </h3>
                      <p className="text-xs text-slate-400">Adjust the volume below to fine-tune your focus background.</p>
                    </div>

                    {/* Volume Slider */}
                    <div className="w-full md:w-48 space-y-2">
                      <div className="flex items-center justify-between text-[10px] text-slate-400 font-bold font-mono">
                        <span>VOLUME</span>
                        <span>{Math.round(ambientVolume * 100)}%</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.05"
                        value={ambientVolume}
                        onChange={(e) => setAmbientVolume(Number(e.target.value))}
                        className="w-full accent-indigo-500 cursor-pointer h-1.5 bg-slate-950 rounded-lg appearance-none"
                      />
                    </div>
                  </div>

                  {/* Sound Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[
                      { id: "brownian", title: "Waterfall Brownian", desc: "Heavy water fall filter mimicking brownian random motion", bg: "bg-emerald-500/5 hover:border-emerald-500/20" },
                      { id: "celestial", title: "Celestial Drone", desc: "Warm major triad chord cluster generated in real time", bg: "bg-indigo-500/5 hover:border-indigo-500/20" },
                      { id: "waves", title: "shoreline Waves", desc: "Slow modular LFO wave swellers rolling onto shore", bg: "bg-cyan-500/5 hover:border-cyan-500/20" }
                    ].map(sound => {
                      const isActive = playingAmbient === sound.id;
                      return (
                        <button
                          key={sound.id}
                          onClick={() => handleToggleAmbient(sound.id as any)}
                          className={`p-5 rounded-2xl border text-left flex flex-col justify-between gap-4 transition cursor-pointer ${sound.bg} ${
                            isActive
                              ? "border-indigo-500 shadow-lg shadow-indigo-600/10 bg-[#101424]"
                              : "border-[#1b223c]/40"
                          }`}
                        >
                          <div className="space-y-1">
                            <h4 className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
                              {sound.title}
                              {isActive && <span className="w-2 h-2 rounded-full bg-indigo-500 animate-ping" />}
                            </h4>
                            <p className="text-[10px] text-slate-400 leading-relaxed font-medium">{sound.desc}</p>
                          </div>
                          
                          <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-400">
                            {isActive ? (
                              <span className="flex items-center gap-1">
                                <Pause className="w-3.5 h-3.5 fill-indigo-400" /> Click to stop
                              </span>
                            ) : (
                              <span className="flex items-center gap-1">
                                <Play className="w-3.5 h-3.5 fill-indigo-400" /> Click to synthesize
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {timerSubTab === "insights" && (
                <div className="space-y-6 max-w-xl mx-auto py-4">
                  {/* Bento grids for focus stats */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div className="p-5 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 text-center space-y-1.5">
                      <span className="text-[9px] font-extrabold tracking-wider uppercase text-slate-500">FOCUS MINUTES</span>
                      <h4 className="text-3xl font-bold font-mono text-indigo-400">{totalFocusMinutes} <span className="text-xs">m</span></h4>
                      <p className="text-[10px] text-slate-500 font-medium">Stamina score</p>
                    </div>

                    <div className="p-5 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 text-center space-y-1.5">
                      <span className="text-[9px] font-extrabold tracking-wider uppercase text-slate-500">SESSIONS DONE</span>
                      <h4 className="text-3xl font-bold font-mono text-emerald-400">{focusSessionsCount}</h4>
                      <p className="text-[10px] text-slate-500 font-medium">Pomodoros completed</p>
                    </div>

                    <div className="p-5 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 text-center space-y-1.5">
                      <span className="text-[9px] font-extrabold tracking-wider uppercase text-slate-500">DAILY STREAK</span>
                      <h4 className="text-3xl font-bold font-mono text-amber-400">{streak} <span className="text-xs">days</span></h4>
                      <p className="text-[10px] text-slate-500 font-medium">Consecutive study days</p>
                    </div>
                  </div>

                  {/* Focus Coaching Insight Box */}
                  <div className="p-6 rounded-2xl bg-[#0c101b] border border-indigo-500/20 text-left space-y-3">
                    <h3 className="text-xs font-bold text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-indigo-400" /> Focus Coach Analysis
                    </h3>
                    <p className="text-xs text-slate-400 leading-relaxed">
                      {totalFocusMinutes === 0
                        ? "Start your first Pomodoro study session! Breaking study blocks into modular 25-minute sprints minimizes cognitive fatigue and maximizes content ingestion."
                        : `Excellent focus stamina! Your total study time of ${totalFocusMinutes} minutes represents real neural rewiring. Consistent block-based study is proven to keep working memory clear while pushing deep recall items safely to long-term memory.`}
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          )}
           {/* 5. AI STUDY ASSISTANT DESK VIEW */}
          {activeTab === "ai-companion" && (
            <motion.div
              key="ai-companion"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-6"
            >
              {/* Back Button */}
              <div className="flex items-center">
                <button
                  onClick={() => setActiveTab("dashboard")}
                  className="py-1.5 px-3 rounded-xl bg-[#0c101b] hover:bg-indigo-600 hover:text-white text-indigo-400 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer border border-[#1b223c]/60"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>
              </div>

              {/* Inner Sub-tab navigation */}
              <div className="flex border-b border-[#1b223c]/40 bg-[#0c101b]/80 p-1 rounded-xl gap-2 w-fit">
                {[
                  { id: "generator", label: "Tutor Generator" },
                  { id: "notepad", label: "Smart Notepad Desk" },
                  { id: "library", label: "Academic Library" }
                ].map((sTab) => (
                  <button
                    key={sTab.id}
                    onClick={() => setAiSubTab(sTab.id as any)}
                    className={`px-4 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition ${
                      aiSubTab === sTab.id
                        ? "bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 font-bold"
                        : "text-slate-400 hover:text-slate-200 border border-transparent"
                    }`}
                  >
                    {sTab.label}
                  </button>
                ))}
              </div>

              {aiSubTab === "generator" && (
                <div className="space-y-6">
                  {/* Study Assistant Controls Card */}
                  <div className="p-6 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 space-y-6">
                    <div>
                      <h3 className="text-sm font-bold text-slate-200 flex items-center gap-2">
                        <Brain className="w-4.5 h-4.5 text-indigo-400" />
                        Specialized AI Academic Tutor
                      </h3>
                      <p className="text-xs text-slate-400 mt-1">
                        Select a high-powered study assistant tool below to generate personalized materials directly.
                      </p>
                    </div>

                    {/* Micro-tool Selector */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {[
                        { id: "planner", title: "Study Planner", desc: "Weekly Schedules" },
                        { id: "explainer", title: "Concept Explainer", desc: "Detailed Breakdowns" },
                        { id: "flashcards", title: "Flip Flashcards", desc: "Active Recall Cards" },
                        { id: "quiz", title: "Practice Quiz", desc: "Multiple Choice Quiz" }
                      ].map(tool => (
                        <button
                          key={tool.id}
                          type="button"
                          onClick={() => {
                            setAiTool(tool.id as any);
                            setAiResponse("");
                            setAiFlashcards([]);
                            setAiQuiz([]);
                          }}
                          className={`p-3.5 rounded-xl text-left transition border cursor-pointer flex flex-col justify-between ${
                            aiTool === tool.id
                              ? "bg-[#101424] border-indigo-500/50 text-slate-100"
                              : "bg-[#080b13] border-[#1b223c]/40 text-slate-400 hover:bg-slate-900"
                          }`}
                        >
                          <span className="text-xs font-bold text-slate-200">{tool.title}</span>
                          <span className="text-[10px] text-slate-500 mt-1 font-medium">{tool.desc}</span>
                        </button>
                      ))}
                    </div>

                    {/* Input Fields */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                          Topic or Subject Area
                        </label>
                        <input
                          type="text"
                          placeholder={
                            aiTool === "planner" ? "e.g. Organic Chemistry Midterm" :
                            aiTool === "explainer" ? "e.g. Mitosis & Meiosis division" :
                            aiTool === "flashcards" ? "e.g. European History Dates" : "e.g. JavaScript Arrays and Scope"
                          }
                          value={aiSubject}
                          onChange={(e) => setAiSubject(e.target.value)}
                          className="w-full bg-[#0a0d16] border border-[#20283f] rounded-xl px-4 py-2.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                          Extra Details / Instruction (Optional)
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Focus on key reactions, explain like I'm 12, etc."
                          value={aiExtraInfo}
                          onChange={(e) => setAiExtraInfo(e.target.value)}
                          className="w-full bg-[#0a0d16] border border-[#20283f] rounded-xl px-4 py-2.5 text-xs text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition"
                        />
                      </div>
                    </div>

                    <div className="flex justify-between items-center pt-2">
                      <div className="text-xs text-slate-500">
                        * Materials can be saved permanently to your Academic Library once generated.
                      </div>
                      <button
                        onClick={handleGenerateStudyMaterials}
                        disabled={aiLoading || !aiSubject.trim()}
                        className="py-2.5 px-5 rounded-xl bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-xs font-semibold flex items-center gap-2 transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-indigo-600/10 border border-indigo-500/20"
                        id="btn-generate-academic-ai"
                      >
                        {aiLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin text-slate-300" />
                            Generating materials...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 text-amber-300 fill-amber-300 animate-pulse" />
                            Create Study Materials
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Interactive Output Block */}
                  <div className="min-h-[200px]">
                    {aiLoading && (
                      <div className="p-12 text-center text-slate-400 border border-dashed border-[#1b223c]/40 rounded-2xl flex flex-col items-center justify-center gap-3">
                        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                        <p className="text-xs">Connecting to Google Gemini API...</p>
                        <p className="text-[10px] text-slate-500">Creating custom academic structures tailored for your student files.</p>
                      </div>
                    )}

                    {/* 1. General Markdown Explainer/Planner Output */}
                    {!aiLoading && aiResponse && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="space-y-4"
                      >
                        <div className="flex justify-between items-center bg-[#0c101b] border border-[#1b223c]/60 p-4 rounded-xl">
                          <span className="text-xs font-semibold text-slate-300">Generated Study Guide</span>
                          <button
                            onClick={() => handleSaveMaterialToLibrary(aiTool as any, aiSubject, aiResponse)}
                            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition flex items-center gap-1.5"
                          >
                            <Bookmark className="w-3.5 h-3.5" /> Save Guide to Library
                          </button>
                        </div>
                        <div className="p-6 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 prose prose-invert prose-xs max-w-none text-slate-300 leading-relaxed font-sans">
                          <Markdown>{aiResponse}</Markdown>
                        </div>
                      </motion.div>
                    )}

                    {/* 2. Interactive Flashcards Flip View */}
                    {!aiLoading && aiFlashcards.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="space-y-4"
                      >
                        <div className="flex justify-between items-center bg-[#0c101b] border border-[#1b223c]/60 p-4 rounded-xl">
                          <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
                            <BookOpen className="w-4 h-4" /> Active Recall Flashcards (Click Card to Flip)
                          </h4>
                          <button
                            onClick={() => handleSaveMaterialToLibrary("flashcards", aiSubject, aiFlashcards)}
                            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition flex items-center gap-1.5"
                          >
                            <Bookmark className="w-3.5 h-3.5" /> Save Flashcard Set
                          </button>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {aiFlashcards.map((card, idx) => (
                            <div
                              key={idx}
                              onClick={() => {
                                setAiFlashcards(prev => prev.map((c, i) => i === idx ? { ...c, flipped: !c.flipped } : c));
                              }}
                              className="h-44 rounded-2xl border border-[#1b223c]/60 p-5 bg-[#0c101b] hover:border-[#2a3458] transition cursor-pointer select-none flex flex-col justify-between"
                            >
                              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
                                Card {idx + 1} • {card.flipped ? "Answer" : "Question"}
                              </div>
                              <div className="flex-1 flex items-center justify-center text-center py-2">
                                <p className="text-xs text-slate-200 font-medium leading-relaxed">
                                  {card.flipped ? card.answer : card.question}
                                </p>
                              </div>
                              <div className="text-[10px] text-center text-indigo-400 font-medium">
                                {card.flipped ? "Tap to see question" : "Tap to flip and check answer"}
                              </div>
                            </div>
                          ))}
                        </div>
                      </motion.div>
                    )}

                    {/* 3. Practice Quiz Interactive View */}
                    {!aiLoading && aiQuiz.length > 0 && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="space-y-4"
                      >
                        <div className="flex justify-between items-center bg-[#0c101b] border border-[#1b223c]/60 p-4 rounded-xl">
                          <h4 className="text-xs font-bold text-indigo-400 uppercase tracking-widest flex items-center gap-1.5">
                            <HelpCircle className="w-4 h-4" /> Customized Practice Quiz
                          </h4>
                          <button
                            onClick={() => handleSaveMaterialToLibrary("quiz", aiSubject, aiQuiz)}
                            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition flex items-center gap-1.5"
                          >
                            <Bookmark className="w-3.5 h-3.5" /> Save Practice Quiz
                          </button>
                        </div>

                        <div className="space-y-4">
                          {aiQuiz.map((q, qIdx) => {
                            const isAnswered = q.selectedAnswer !== null;
                            return (
                              <div
                                key={qIdx}
                                className="p-5 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 space-y-4"
                              >
                                <div className="flex items-start gap-2.5">
                                  <span className="w-5 h-5 rounded-full bg-slate-800 text-[10px] font-bold text-slate-400 flex items-center justify-center shrink-0 mt-0.5">
                                    {qIdx + 1}
                                  </span>
                                  <p className="text-xs font-bold text-slate-200 leading-relaxed">
                                    {q.question}
                                  </p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 pl-7">
                                  {q.options.map((option, optIdx) => {
                                    const isSelected = q.selectedAnswer === optIdx;
                                    const isCorrect = optIdx === q.correctIndex;
                                    let buttonStyle = "bg-[#080b13] border-[#1b223c]/40 text-slate-300 hover:bg-slate-900";

                                    if (isAnswered) {
                                      if (isSelected) {
                                        buttonStyle = isCorrect
                                          ? "bg-emerald-950/40 border-emerald-500 text-emerald-300"
                                          : "bg-red-950/40 border-red-500 text-red-300";
                                      } else if (isCorrect) {
                                        buttonStyle = "bg-emerald-950/20 border-emerald-500/50 text-emerald-300";
                                      } else {
                                        buttonStyle = "bg-[#080b13]/40 border-[#1b223c]/20 text-slate-500 cursor-not-allowed";
                                      }
                                    } else if (isSelected) {
                                      buttonStyle = "bg-[#101424] border-indigo-500 text-slate-100";
                                    }

                                    return (
                                      <button
                                        key={optIdx}
                                        type="button"
                                        onClick={() => !isAnswered && handleSelectQuizOption(qIdx, optIdx)}
                                        disabled={isAnswered}
                                        className={`p-3 rounded-xl border text-left text-xs font-medium transition cursor-pointer flex justify-between items-center ${buttonStyle}`}
                                      >
                                        <span>{option}</span>
                                        {isAnswered && isCorrect && <Check className="w-4 h-4 text-emerald-400" />}
                                        {isAnswered && isSelected && !isCorrect && <X className="w-4 h-4 text-red-400" />}
                                      </button>
                                    );
                                  })}
                                </div>

                                {isAnswered && (
                                  <motion.div
                                    initial={{ opacity: 0, y: -4 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    className={`p-4 rounded-xl text-xs flex items-start gap-2.5 ${
                                      q.selectedAnswer === q.correctIndex
                                        ? "bg-emerald-950/15 border border-emerald-500/20 text-emerald-300"
                                        : "bg-red-950/15 border border-red-500/20 text-red-300"
                                    }`}
                                  >
                                    <Lightbulb className="w-4 h-4 shrink-0 mt-0.5 text-indigo-400" />
                                    <div>
                                      <p className="font-bold">
                                        {q.selectedAnswer === q.correctIndex ? "Correct!" : "Incorrect"}
                                      </p>
                                      <p className="mt-1 text-slate-400 leading-relaxed">
                                        {q.explanation}
                                      </p>
                                    </div>
                                  </motion.div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}

                    {/* Default placeholder */}
                    {!aiLoading && !aiResponse && aiFlashcards.length === 0 && aiQuiz.length === 0 && (
                      <div className="p-12 text-center text-slate-500 border border-dashed border-[#1b223c]/40 rounded-2xl flex flex-col items-center justify-center gap-3">
                        <Brain className="w-10 h-10 text-slate-600 animate-pulse" />
                        <p className="text-xs">Ready to synthesize study resources.</p>
                        <p className="text-[10px] text-slate-600">Choose a tool, specify your homework/concept, and click Generate.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {aiSubTab === "notepad" && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  {/* Left Notes Area */}
                  <div className="lg:col-span-5 p-6 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 space-y-4">
                    <div>
                      <h3 className="text-xs font-bold text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
                        <Bookmark className="w-4 h-4 text-indigo-400" /> Lecture Notes Input
                      </h3>
                      <p className="text-[11px] text-slate-500 mt-1">Paste your messy notes, curriculum lists, or reference paragraphs below.</p>
                    </div>

                    <textarea
                      value={notepadText}
                      onChange={(e) => setNotepadText(e.target.value)}
                      placeholder="e.g. Pasteurization is a process in which water and certain packaged and non-packaged foods are treated with mild heat, usually to less than 100 °C, to eliminate pathogens and extend shelf life..."
                      className="w-full min-h-[250px] bg-[#080b13] border border-[#1b223c]/40 rounded-xl p-4 text-xs text-slate-200 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition resize-none leading-relaxed"
                    />

                    {/* Action Selector */}
                    <div className="space-y-1.5">
                      <label className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block">
                        Select Notepad Processor Action
                      </label>
                      <select
                        value={notepadAction}
                        onChange={(e) => setNotepadAction(e.target.value as any)}
                        className="w-full bg-[#0a0d16] border border-[#20283f] rounded-xl px-4 py-2.5 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-indigo-500 transition cursor-pointer"
                      >
                        <option value="summarize">📝 Create Structured Bullet Summary</option>
                        <option value="outlines">🗺️ Generate Hierarchical Syllabus Outline</option>
                        <option value="questions">❓ Design Active-Recall Self Tests</option>
                        <option value="simplify">👶 Explain Complex Concepts simply (ELI5)</option>
                      </select>
                    </div>

                    <div className="pt-2">
                      <button
                        onClick={handleGenerateNotepadConcept}
                        disabled={notepadLoading || !notepadText.trim()}
                        className="w-full py-2.5 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition flex items-center justify-center gap-1.5 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-indigo-600/10 cursor-pointer"
                      >
                        {notepadLoading ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" /> Analyzing notes with Gemini...
                          </>
                        ) : (
                          <>
                            <Sparkles className="w-4 h-4 text-amber-300" /> Process Lecture Notes
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Right Output Area */}
                  <div className="lg:col-span-7 flex flex-col min-h-[350px]">
                    {notepadLoading && (
                      <div className="flex-1 p-12 text-center text-slate-400 border border-dashed border-[#1b223c]/40 rounded-2xl flex flex-col items-center justify-center gap-3 bg-[#0c101b]/40">
                        <Loader2 className="w-8 h-8 text-indigo-400 animate-spin" />
                        <p className="text-xs">Synthesizing Smart Notepad outputs...</p>
                      </div>
                    )}

                    {!notepadLoading && notepadResult && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        className="space-y-4 flex flex-col h-full"
                      >
                        <div className="p-4 rounded-xl bg-[#0c101b] border border-[#1b223c]/60 flex items-center justify-between gap-4">
                          <span className="text-xs font-bold text-slate-300">Smart Processor Result</span>
                          <button
                            onClick={() => handleSaveMaterialToLibrary("notepad", "Lecture Smart Note", notepadResult)}
                            className="px-3.5 py-1.5 rounded-lg bg-[#080b13] hover:bg-slate-900 border border-[#1b223c]/60 text-slate-200 text-xs font-bold transition flex items-center gap-1.5"
                          >
                            <Bookmark className="w-3.5 h-3.5 text-indigo-400" /> Save Summary to Library
                          </button>
                        </div>
                        <div className="flex-1 p-6 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 prose prose-invert prose-xs max-w-none text-slate-300 leading-relaxed font-sans overflow-y-auto max-h-[450px]">
                          <Markdown>{notepadResult}</Markdown>
                        </div>
                      </motion.div>
                    )}

                    {!notepadLoading && !notepadResult && (
                      <div className="flex-1 p-12 text-center text-slate-500 border border-dashed border-[#1b223c]/40 rounded-2xl flex flex-col items-center justify-center gap-3 bg-[#0c101b]/20">
                        <FileText className="w-10 h-10 text-slate-700 animate-pulse" />
                        <p className="text-xs">Your processed notes will stream here.</p>
                        <p className="text-[10px] text-slate-600">Enter lecture details on the left and click Process.</p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {aiSubTab === "library" && (
                <div className="space-y-6">
                  {/* Library Grid */}
                  <div>
                    <h3 className="text-xs font-bold text-slate-200 uppercase tracking-widest flex items-center gap-1.5">
                      <Bookmark className="w-4 h-4 text-indigo-400" /> Academic Materials Vault
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">Review saved study plans, custom checklists, practice quizzes, and active recall card decks.</p>
                  </div>

                  {savedMaterials.length === 0 ? (
                    <div className="p-12 text-center text-slate-500 border border-dashed border-[#1b223c]/40 rounded-2xl flex flex-col items-center justify-center gap-3 bg-[#0c101b]/20">
                      <Inbox className="w-10 h-10 text-slate-700 animate-pulse" />
                      <p className="text-xs">Your study vault is empty.</p>
                      <p className="text-[10px] text-slate-600">Generate materials in the Generator or Smart Notepad, and click "Save" to build your vault.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {savedMaterials.map((mat) => {
                        let iconColor = "text-indigo-400 bg-indigo-500/10";
                        if (mat.type === "quiz") iconColor = "text-emerald-400 bg-emerald-500/10";
                        if (mat.type === "flashcards") iconColor = "text-rose-400 bg-rose-500/10";
                        if (mat.type === "notepad") iconColor = "text-cyan-400 bg-cyan-500/10";

                        return (
                          <div
                            key={mat.id}
                            className="p-5 rounded-2xl bg-[#0c101b] border border-[#1b223c]/60 flex flex-col justify-between gap-4 group hover:border-indigo-500/30 transition"
                          >
                            <div className="space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className={`text-[8px] font-extrabold tracking-wider uppercase px-2 py-0.5 rounded border border-[#1b223c]/10 ${iconColor}`}>
                                  {mat.type === "planner" ? "Weekly Plan" : mat.type === "explainer" ? "Concept Explainer" : mat.type === "flashcards" ? "Flashcards Deck" : mat.type === "quiz" ? "Academic Quiz" : "Lecture Note"}
                                </span>
                                <span className="text-[9px] text-slate-500 font-mono font-medium">{mat.timestamp}</span>
                              </div>
                              <h4 className="text-xs font-bold text-slate-200 line-clamp-1 group-hover:text-indigo-300 transition">{mat.title}</h4>
                              <p className="text-[10px] text-slate-400 font-medium font-mono">Topic: {mat.subject}</p>
                            </div>

                            <div className="flex items-center justify-between border-t border-[#1b223c]/30 pt-3">
                              <button
                                onClick={() => {
                                  // Open material in visual reader popup or inline display!
                                  // Let's implement an inline toggle reader in the library by storing active reading ID!
                                  // To make it super robust, let's load it into the active Generator states so they can review/play it directly!
                                  if (mat.type === "flashcards") {
                                    setAiTool("flashcards");
                                    setAiSubject(mat.subject);
                                    setAiFlashcards(mat.content);
                                    setAiSubTab("generator");
                                  } else if (mat.type === "quiz") {
                                    setAiTool("quiz");
                                    setAiSubject(mat.subject);
                                    setAiQuiz(mat.content);
                                    setAiSubTab("generator");
                                  } else if (mat.type === "notepad") {
                                    setNotepadText("");
                                    setNotepadResult(mat.content);
                                    setAiSubTab("notepad");
                                  } else {
                                    setAiTool(mat.type as any);
                                    setAiSubject(mat.subject);
                                    setAiResponse(mat.content);
                                    setAiSubTab("generator");
                                  }
                                }}
                                className="text-[10px] font-bold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 cursor-pointer"
                              >
                                <Eye className="w-3.5 h-3.5" /> Read / Practice
                              </button>

                              <button
                                onClick={() => handleDeleteSavedMaterial(mat.id)}
                                className="p-1 rounded text-slate-600 hover:text-red-400 transition"
                                title="Delete saved material"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}

        </AnimatePresence>

        {/* Delete Task Confirmation Dialog Modal */}
        <AnimatePresence>
          {taskToDelete && (() => {
            const targetTask = tasks.find(t => t.id === taskToDelete);
            if (!targetTask) return null;
            return (
              <div className="fixed inset-0 bg-[#06080e]/80 backdrop-blur-sm flex items-center justify-center p-4 z-[9999]">
                <motion.div
                  initial={{ opacity: 0, scale: 0.95, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 10 }}
                  className="bg-[#0c101b] border border-[#1b223c] rounded-2xl p-6 max-w-sm w-full shadow-2xl shadow-rose-950/10 space-y-5"
                >
                  <div className="flex items-start gap-4">
                    <div className="p-3 rounded-xl bg-rose-500/10 text-rose-400 shrink-0">
                      <AlertTriangle className="w-5 h-5" />
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-sm font-bold text-slate-200 uppercase tracking-wider">Delete Academic Task?</h3>
                      <p className="text-xs text-slate-400 leading-relaxed mt-1">
                        Are you sure you want to remove <span className="text-rose-300 font-semibold">"{targetTask.title}"</span>? This action cannot be undone.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#1b223c]/40">
                    <button
                      type="button"
                      onClick={() => setTaskToDelete(null)}
                      className="py-2 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        handleDeleteTask(taskToDelete);
                        setTaskToDelete(null);
                      }}
                      className="py-2 px-5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition cursor-pointer shadow-md shadow-rose-600/10"
                    >
                      Delete Task
                    </button>
                  </div>
                </motion.div>
              </div>
            );
          })()}
        </AnimatePresence>
      </div>
    </div>
  );
}

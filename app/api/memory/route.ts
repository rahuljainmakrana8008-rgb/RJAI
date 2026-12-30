
import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import path from "path";


const memoryDir = path.join(process.cwd(), "data");
const memoryFile = path.join(memoryDir, "jarvis-memory.json");

type Memory = {
  id: string;
  content: string;
  category: string;
  createdAt: string;
  updatedAt: string;
};

async function readMemories(): Promise<Memory[]> {
  try {
    const data = await fs.readFile(memoryFile, "utf-8");
    return JSON.parse(data) as Memory[];
  } catch {
    return [];
  }
}

async function saveMemories(memories: Memory[]) {
  await fs.mkdir(memoryDir, { recursive: true });
  await fs.writeFile(
    memoryFile,
    JSON.stringify(memories, null, 2),
    "utf-8"
  );
}

// GET: Retrieve all memories
export async function GET() {
  try {
    const memories = await readMemories();
    return NextResponse.json({ success: true, memories });
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to retrieve memories" },
      { status: 500 }
    );
  }
}

// POST: Save a new memory
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const content = String(body.content || "").trim();
    const category = String(body.category || "general").trim();

    if (!content) {
      return NextResponse.json(
        { success: false, error: "Memory content is required" },
        { status: 400 }
      );
    }

    const memories = await readMemories();

    const memory: Memory = {
      id: crypto.randomUUID(),
      content,
      category,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    memories.push(memory);
    await saveMemories(memories);

    return NextResponse.json({ success: true, memory });
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to save memory" },
      { status: 500 }
    );
  }
}

// DELETE: Remove a memory by ID
export async function DELETE(request: NextRequest) {
  try {
    const body = await request.json();
    const id = String(body.id || "");

    if (!id) {
      return NextResponse.json(
        { success: false, error: "Memory ID is required" },
        { status: 400 }
      );
    }

    const memories = await readMemories();
    const updatedMemories = memories.filter((memory) => memory.id !== id);

    await saveMemories(updatedMemories);

    return NextResponse.json({
      success: true,
      deleted: memories.length !== updatedMemories.length,
    });
  } catch {
    return NextResponse.json(
      { success: false, error: "Unable to delete memory" },
      { status: 500 }
    );
  }
}


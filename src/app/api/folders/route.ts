import { NextRequest, NextResponse } from 'next/server';
import { getUserId, unauthorized } from '@/lib/auth';
import { createFolder, deleteFolder, FolderError, listFolders, renameFolder } from '@/lib/workspace';
import { logError } from '@/lib/log';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

function fail(err: unknown, what: string) {
  if (err instanceof FolderError) return NextResponse.json({ error: err.message }, { status: err.status });
  logError(`folder-${what}`, err);
  return NextResponse.json({ error: `Could not ${what} the folder` }, { status: 500 });
}

export async function GET() {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    return NextResponse.json({ folders: await listFolders(userId) });
  } catch (err) {
    logError('folders-list', err);
    return NextResponse.json({ error: 'Could not load folders' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    const body = await req.json().catch(() => null);
    return NextResponse.json({ folder: await createFolder(userId, body?.name) }, { status: 201 });
  } catch (err) {
    return fail(err, 'create');
  }
}

export async function PATCH(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    const body = await req.json().catch(() => null);
    return NextResponse.json({ folder: await renameFolder(userId, body?.name, body?.newName) });
  } catch (err) {
    return fail(err, 'rename');
  }
}

export async function DELETE(req: NextRequest) {
  const userId = await getUserId();
  if (!userId) return unauthorized();

  try {
    await deleteFolder(userId, new URL(req.url).searchParams.get('name'));
    return NextResponse.json({ success: true });
  } catch (err) {
    return fail(err, 'delete');
  }
}

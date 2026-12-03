import { prisma } from '@/lib/db';
import { getCurrentUser } from '@/lib/auth';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user?.id) {
      return Response.json({ error: 'UNAUTHORIZED' }, { status: 401 });
    }

    const notifications = await prisma.notification.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' }
    });

    return Response.json({ notifications });
  } catch (err) {
    console.error('NOTIFICATIONS_GET_ERROR:', err);
    return Response.json({ error: 'NOTIFICATIONS_FAILED' }, { status: 500 });
  }
}
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

/** Accept invite via ?token= — also used as page redirect target */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const token = searchParams.get('token')
  if (!token) {
    return NextResponse.redirect(`${origin}/auth/login`)
  }

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.redirect(
      `${origin}/auth/login?next=${encodeURIComponent(`/auth/accept-invite?token=${token}`)}`,
    )
  }

  const { data: invite, error } = await supabase
    .from('organization_invites')
    .select('*')
    .eq('token', token)
    .is('accepted_at', null)
    .maybeSingle()

  if (error || !invite) {
    return NextResponse.redirect(`${origin}/dashboard?invite=invalid`)
  }

  if (user.email && invite.email.toLowerCase() !== user.email.toLowerCase()) {
    return NextResponse.redirect(`${origin}/dashboard?invite=email-mismatch`)
  }

  const { error: memErr } = await supabase.from('organization_members').insert({
    organization_id: invite.organization_id,
    user_id: user.id,
    role: invite.role,
  })

  if (memErr && !memErr.message.includes('duplicate')) {
    return NextResponse.redirect(`${origin}/dashboard?invite=error`)
  }

  await supabase
    .from('organization_invites')
    .update({ accepted_at: new Date().toISOString() })
    .eq('id', invite.id)

  return NextResponse.redirect(`${origin}/dashboard?invite=ok`)
}

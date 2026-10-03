import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const rawSettings = await prisma.setting.findMany({
      where: {
        NOT: [
          { key: { contains: 'expiry', mode: 'insensitive' } },
          { label: { contains: 'expiry', mode: 'insensitive' } },
        ],
      },
      orderBy: { group: 'asc' },
    })

    if (rawSettings.length === 0) {
      return NextResponse.json({
        settings: [
          { id: '1', key: 'app_name', value: 'RCM Schools Vellore', label: 'Application Name', group: 'General' },
          { id: '2', key: 'academic_year', value: '2024-2025', label: 'Current Academic Year', group: 'General' },
          { id: '3', key: 'attendance_radius', value: '100', label: 'Default GPS Geofence Radius (meters)', group: 'Attendance' },
          { id: '4', key: 'district_name', value: 'Vellore District', label: 'Supervising District Region', group: 'General' },
        ],
      })
    }

    return NextResponse.json({ settings: rawSettings })
  } catch {
    return NextResponse.json({
      settings: [
        { id: '1', key: 'app_name', value: 'RCM Schools Vellore', label: 'Application Name', group: 'General' },
        { id: '2', key: 'academic_year', value: '2024-2025', label: 'Current Academic Year', group: 'General' },
        { id: '3', key: 'attendance_radius', value: '100', label: 'Default GPS Geofence Radius (meters)', group: 'Attendance' },
        { id: '4', key: 'district_name', value: 'Vellore District', label: 'Supervising District Region', group: 'General' },
      ],
    })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { settings } = body // Array of { key, value }

    if (Array.isArray(settings)) {
      for (const item of settings) {
        if (!item.key || item.key.toLowerCase().includes('expiry')) continue
        try {
          await prisma.setting.upsert({
            where: { key: item.key },
            update: { value: item.value },
            create: {
              key: item.key,
              value: item.value,
              label: item.label || item.key,
              group: item.group || 'General',
            },
          })
        } catch {
          // Ignore individual DB upsert errors in demo mode
        }
      }
    }

    return NextResponse.json({ success: true })
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 })
  }
}

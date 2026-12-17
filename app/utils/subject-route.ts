export interface SubjectRouteLesson {
  path: string
  number: number
  title: string
  topic: string
  minutes: number
  state: 'current' | 'done' | 'review' | 'upcoming' | 'placeholder'
}

export interface RoutePoint { x: number, y: number }

export interface SubjectRoutePoint extends SubjectRouteLesson, RoutePoint {
  beginsSection: boolean
}

export interface SubjectRouteLayout {
  width: number
  height: number
  points: SubjectRoutePoint[]
  start: RoutePoint
  finish: RoutePoint
}

export interface RouteClip extends RoutePoint {
  width: number
  height: number
}

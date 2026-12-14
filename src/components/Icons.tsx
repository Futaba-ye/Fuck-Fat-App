import React from 'react';
import Svg, { Circle, Line, Path, Polyline, Rect } from 'react-native-svg';

interface IconProps {
  size?: number;
  color?: string;
  fill?: string;
}

export function CalendarIcon({ size = 22, color = '#2E161C' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={3} y={5} width={18} height={16} rx={3.5} stroke={color} strokeWidth={2} />
      <Line x1={3} y1={10} x2={21} y2={10} stroke={color} strokeWidth={2} />
      <Line x1={8} y1={3} x2={8} y2={6.5} stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Line x1={16} y1={3} x2={16} y2={6.5} stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Circle cx={8} cy={14} r={1.2} fill={color} />
      <Circle cx={12} cy={14} r={1.2} fill={color} />
      <Circle cx={16} cy={14} r={1.2} fill={color} />
      <Circle cx={8} cy={17.5} r={1.2} fill={color} />
      <Circle cx={12} cy={17.5} r={1.2} fill={color} />
    </Svg>
  );
}

export function RecordIcon({ size = 22, color = '#2E161C' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={4.5} y={3.5} width={15} height={17.5} rx={3} stroke={color} strokeWidth={2} />
      <Line x1={8.5} y1={9} x2={15.5} y2={9} stroke={color} strokeWidth={1.9} strokeLinecap="round" />
      <Line x1={8.5} y1={13} x2={15.5} y2={13} stroke={color} strokeWidth={1.9} strokeLinecap="round" />
      <Line x1={8.5} y1={17} x2={12.5} y2={17} stroke={color} strokeWidth={1.9} strokeLinecap="round" />
      <Line x1={3} y1={7.5} x2={5.5} y2={7.5} stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Line x1={3} y1={12} x2={5.5} y2={12} stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Line x1={3} y1={16.5} x2={5.5} y2={16.5} stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function ReportIcon({ size = 22, color = '#2E161C' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line x1={3.5} y1={20} x2={20.5} y2={20} stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Rect x={5} y={12} width={3.6} height={8} rx={1.2} stroke={color} strokeWidth={1.9} />
      <Rect x={10.2} y={7.5} width={3.6} height={12.5} rx={1.2} stroke={color} strokeWidth={1.9} />
      <Rect x={15.4} y={4.5} width={3.6} height={15.5} rx={1.2} stroke={color} strokeWidth={1.9} />
    </Svg>
  );
}

export function ProfileIcon({ size = 22, color = '#2E161C' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={9} stroke={color} strokeWidth={2} />
      <Circle cx={9.2} cy={10.5} r={1.2} fill={color} />
      <Circle cx={14.8} cy={10.5} r={1.2} fill={color} />
      <Path
        d="M8.8 14.5C9.7 16 11 16.5 12 16.5C13 16.5 14.3 16 15.2 14.5"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
      />
    </Svg>
  );
}

export function PlusIcon({ size = 26, color = '#2E161C' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Line x1={12} y1={4.5} x2={12} y2={19.5} stroke={color} strokeWidth={2.8} strokeLinecap="round" />
      <Line x1={4.5} y1={12} x2={19.5} y2={12} stroke={color} strokeWidth={2.8} strokeLinecap="round" />
    </Svg>
  );
}

export function BackIcon({ size = 20, color = '#2E161C' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Polyline
        points="15 5 8 12 15 19"
        stroke={color}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ChevronRightIcon({ size = 18, color = '#7B5E66' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Polyline
        points="9 6 15 12 9 18"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ChevronLeftIcon({ size = 18, color = '#2E161C' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Polyline
        points="15 6 9 12 15 18"
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function PencilIcon({ size = 16, color = '#2E161C' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M16.5 3.5L20.5 7.5L8 20H4V16L16.5 3.5Z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Line x1={13.5} y1={6.5} x2={17.5} y2={10.5} stroke={color} strokeWidth={1.8} />
    </Svg>
  );
}

export function FlameIcon({ size = 20, color = '#2E161C', fill = '#FF96AC' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12.5 2.5C12.5 2.5 18 7 18 13.2C18 16.9 15.3 20 12 20C8.7 20 6 16.9 6 13.2C6 10.7 7.2 8.6 8.6 7.2C8.6 9 9.7 10 10.6 10C10.2 7.4 11.4 4.5 12.5 2.5Z"
        fill={fill}
        stroke={color}
        strokeWidth={1.9}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function CameraIcon({ size = 20, color = '#2E161C' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M4 8.5C4 7.4 4.9 6.5 6 6.5H8L9.5 4.5H14.5L16 6.5H18C19.1 6.5 20 7.4 20 8.5V17.5C20 18.6 19.1 19.5 18 19.5H6C4.9 19.5 4 18.6 4 17.5V8.5Z"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
      <Circle cx={12} cy={13} r={3.2} stroke={color} strokeWidth={2} />
    </Svg>
  );
}

export function GalleryIcon({ size = 20, color = '#2E161C' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Rect x={3.5} y={4.5} width={17} height={15} rx={3} stroke={color} strokeWidth={2} />
      <Circle cx={9} cy={9.5} r={1.6} fill={color} />
      <Path
        d="M4.5 16.5L9.5 12L13.5 15.5L16.5 13L19.5 16.5"
        stroke={color}
        strokeWidth={1.9}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function SparkleIcon({ size = 18, color = '#2E161C', fill = '#FF96AC' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Path
        d="M12 2.5L14.2 9.8L21.5 12L14.2 14.2L12 21.5L9.8 14.2L2.5 12L9.8 9.8L12 2.5Z"
        fill={fill}
        stroke={color}
        strokeWidth={1.8}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function ClockIcon({ size = 17, color = '#2E161C' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Circle cx={12} cy={12} r={8.5} stroke={color} strokeWidth={2} />
      <Polyline points="12 7.5 12 12 15 14" stroke={color} strokeWidth={2} strokeLinecap="round" />
    </Svg>
  );
}

export function TrashIcon({ size = 18, color = '#E2554A' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Polyline points="4 7 20 7" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Path d="M9 4H15" stroke={color} strokeWidth={2} strokeLinecap="round" />
      <Path
        d="M6.5 7L7.5 19.5C7.6 20.3 8.2 21 9 21H15C15.8 21 16.4 20.3 16.5 19.5L17.5 7"
        stroke={color}
        strokeWidth={2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

export function CheckIcon({ size = 16, color = '#2E161C' }: IconProps) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <Polyline
        points="5 12.5 10 17.5 19 7"
        stroke={color}
        strokeWidth={2.6}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

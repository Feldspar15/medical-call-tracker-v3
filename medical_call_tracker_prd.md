# Medical Call Tracker - Product Requirements Document

## 1. Executive Summary

**Product Name:** MedCall Tracker  
**Version:** 1.0  
**Target Users:** Doctors and medical professionals on call duty  
**Problem Statement:** Healthcare professionals working night shifts and weekend calls struggle to efficiently track, document, and retrieve call logs, leading to incomplete records and administrative burden.

**Solution:** A web-based application that automatically logs incoming calls, captures essential details, and provides easy data retrieval and export functionality.

## 2. Product Overview

### 2.1 Vision
Streamline call documentation for on-call medical professionals, ensuring accurate record-keeping with minimal effort during high-stress situations.

### 2.2 Goals
- **Primary:** Reduce time spent on call documentation by 80%
- **Secondary:** Improve accuracy of call records for billing and administrative purposes
- **Tertiary:** Provide easy data export for reporting and analysis

### 2.3 Success Metrics
- User adoption rate among target medical facilities
- Reduction in documentation time per call
- Data export frequency and usage
- User satisfaction scores

## 3. Technical Architecture

### 3.1 Technology Stack
- **Frontend:** Next.js 14+ with TypeScript
- **Styling:** Tailwind CSS
- **Backend:** Python FastAPI
- **Database:** PostgreSQL (Free tier - Supabase or Railway)
- **Authentication:** NextAuth.js
- **Deployment:** Replit (primary), Vercel (alternative)
- **Version Control:** GitHub
- **File Export:** xlsx library for Excel generation

### 3.2 System Architecture
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Next.js       │    │   FastAPI       │    │   PostgreSQL    │
│   Frontend      │◄──►│   Backend       │◄──►│   Database      │
│   (Tailwind)    │    │   (Python)      │    │   (Supabase)    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

## 4. User Personas

### Primary Persona: Dr. Sarah Chen
- **Role:** Emergency Medicine Resident
- **Context:** Works 12-hour night shifts, handles 15-25 calls per shift
- **Pain Points:** Paper logs get lost, hard to remember call details, time-consuming documentation
- **Goals:** Quick logging, accurate records, easy handoff to day team

## 5. Functional Requirements

### 5.1 Authentication System
- **FR-001:** Secure user login with email/password
- **FR-002:** User profile management (name, hospital, specialty)
- **FR-003:** Session persistence across browser refreshes

### 5.2 Dashboard Features
- **FR-004:** Landing page displays user name and login timestamp
- **FR-005:** Tile-based view of previous on-call dates
- **FR-006:** Click-to-expand functionality showing full call records for each date
- **FR-007:** Current shift status indicator (active/inactive)

### 5.3 Call Logging System
- **FR-008:** Auto-capture call start time when "New Call" button pressed
- **FR-009:** Manual input fields for:
  - Caller identification (hospital/department)
  - MRN (Medical Record Number) - optional
  - Call notes/brief story
  - Call priority level
- **FR-010:** Auto-calculate call duration when call marked as complete
- **FR-011:** Auto-save functionality (no manual save required)

### 5.4 Shift Management
- **FR-012:** Manual shift start functionality
- **FR-013:** Automatic shift end at 8:00 AM
- **FR-014:** Shift summary generation
- **FR-015:** Ability to manually end shift early

### 5.5 Callback Feature
- **FR-016:** Separate "Callback" logging mode
- **FR-017:** Auto-timestamp callback initiation
- **FR-018:** Input fields for:
  - Hospital/department being called
  - MRN
  - Purpose of callback
  - Manual end time input
- **FR-019:** Callback duration calculation

### 5.6 Data Export
- **FR-020:** Excel export functionality (green button)
- **FR-021:** Export options:
  - Current shift only
  - Date range selection
  - All historical data
- **FR-022:** Excel format includes:
  - Date/Time columns
  - Call type (incoming/callback)
  - Duration
  - Caller/Called party
  - MRN
  - Notes

## 6. Non-Functional Requirements

### 6.1 Performance
- **NFR-001:** Page load time < 2 seconds
- **NFR-002:** Call logging response time < 500ms
- **NFR-003:** Excel export generation < 10 seconds for 1000 records

### 6.2 Usability
- **NFR-004:** Mobile-responsive design (works on phones/tablets)
- **NFR-005:** Intuitive interface requiring < 5 minutes training
- **NFR-006:** Accessible design (WCAG 2.1 AA compliance)

### 6.3 Reliability
- **NFR-007:** 99.5% uptime
- **NFR-008:** Automatic data backup every 30 minutes
- **NFR-009:** Data retention for minimum 2 years

### 6.4 Security
- **NFR-010:** HIPAA-compliant data handling
- **NFR-011:** Encrypted data transmission (HTTPS)
- **NFR-012:** Encrypted data storage
- **NFR-013:** User session timeout after 24 hours of inactivity

## 7. User Interface Specifications

### 7.1 Color Scheme
- **Primary:** Medical blue (#0066CC)
- **Secondary:** Clean white (#FFFFFF)
- **Accent:** Success green (#10B981) for export button
- **Alert:** Medical red (#DC2626) for urgent calls
- **Background:** Light gray (#F9FAFB)

### 7.2 Layout Structure
```
┌─────────────────────────────────────────┐
│ Header: User Name | Current Time | Logout│
├─────────────────────────────────────────┤
│ Shift Status: [Active/Inactive] [Start] │
├─────────────────────────────────────────┤
│ Quick Actions: [New Call] [Callback]    │
├─────────────────────────────────────────┤
│ ┌─────┐ ┌─────┐ ┌─────┐ ┌─────┐        │
│ │Date │ │Date │ │Date │ │Date │        │
│ │Tile │ │Tile │ │Tile │ │Tile │        │
│ └─────┘ └─────┘ └─────┘ └─────┘        │
├─────────────────────────────────────────┤
│           [Export Data] (Green)         │
└─────────────────────────────────────────┘
```

### 7.3 Key UI Components
- **Call Logging Modal:** Overlay form for quick call entry
- **Date Tiles:** Clickable cards showing shift dates and call counts
- **Export Button:** Prominent green button for Excel download
- **Timer Display:** Real-time call duration counter

## 8. Database Schema

### 8.1 Users Table
```sql
users (
  id: UUID PRIMARY KEY,
  email: VARCHAR UNIQUE,
  name: VARCHAR,
  hospital: VARCHAR,
  specialty: VARCHAR,
  created_at: TIMESTAMP,
  updated_at: TIMESTAMP
)
```

### 8.2 Shifts Table
```sql
shifts (
  id: UUID PRIMARY KEY,
  user_id: UUID REFERENCES users(id),
  start_time: TIMESTAMP,
  end_time: TIMESTAMP,
  date: DATE,
  status: ENUM('active', 'completed'),
  created_at: TIMESTAMP
)
```

### 8.3 Calls Table
```sql
calls (
  id: UUID PRIMARY KEY,
  shift_id: UUID REFERENCES shifts(id),
  type: ENUM('incoming', 'callback'),
  start_time: TIMESTAMP,
  end_time: TIMESTAMP,
  duration_seconds: INTEGER,
  caller_info: TEXT,
  mrn: VARCHAR,
  notes: TEXT,
  priority: ENUM('low', 'medium', 'high', 'urgent'),
  created_at: TIMESTAMP
)
```

## 9. Implementation Phases

### Phase 1: Core MVP (Weeks 1-3)
- User authentication
- Basic dashboard with tiles
- Simple call logging
- Shift start/stop functionality

### Phase 2: Enhanced Features (Weeks 4-5)
- Callback functionality
- Excel export
- Data filtering and search

### Phase 3: Polish & Deploy (Week 6)
- UI/UX improvements
- Mobile optimization
- Testing and deployment

## 10. Risk Assessment

### Technical Risks
- **Database limits:** Free tier limitations may require upgrade
- **Replit constraints:** Performance issues with high traffic
- **HIPAA compliance:** Ensuring proper data handling

### Mitigation Strategies
- Monitor usage and plan for paid tiers
- Alternative deployment options (Vercel, Netlify)
- Legal review of data handling practices

## 11. Success Criteria

### Launch Criteria
- [ ] All functional requirements implemented
- [ ] Security audit completed
- [ ] Performance benchmarks met
- [ ] User acceptance testing passed

### Post-Launch Metrics
- 90% user satisfaction score
- <5 bug reports per 100 users
- 50% reduction in documentation time

## 12. Dependencies

### External Services
- Supabase/Railway for database hosting
- GitHub for code repository
- Replit for deployment
- Email service for authentication

### Third-Party Libraries
- NextAuth.js for authentication
- Tailwind UI components
- xlsx for Excel generation
- date-fns for date handling

---

**Document Version:** 1.0  
**Last Updated:** August 25, 2025  
**Next Review:** September 15, 2025
// 1. AIRPORTS & CURATED FLIGHT INVENTORY
    const AIRPORTS = {
      DEL: { code: 'DEL', name: 'Delhi', airport: 'Indira Gandhi Intl', terminal: 'T3' },
      BOM: { code: 'BOM', name: 'Mumbai', airport: 'Chhatrapati Shivaji', terminal: 'T2' },
      BLR: { code: 'BLR', name: 'Bengaluru', airport: 'Kempegowda Intl', terminal: 'T1' },
      GOI: { code: 'GOI', name: 'Goa', airport: 'Manohar / Dabolim Intl', terminal: 'T1' },
      HYD: { code: 'HYD', name: 'Hyderabad', airport: 'Rajiv Gandhi Intl', terminal: 'T1' },
      DXB: { code: 'DXB', name: 'Dubai', airport: 'Dubai International', terminal: 'T3' }
    };

    let selectedOriginCode = 'DEL';
    let selectedDestCode = 'BOM';

    let FLIGHTS_DB = [
      {
        id: 'FL-101', type: 'direct', airline: 'Vistara Atelier', code: 'UK-945', aircraft: 'Airbus A320neo',
        depTime: '08:30', arrTime: '10:45', slot: 'morning', durationMins: 135, durationText: '2h 15m',
        stops: 0, baseFare: 4900, priceInsight: 'Low Fare vs 30-day avg', baggage: '15 kg Check-in + 7 kg Cabin',
        delayRisk: 'Low Delay Risk', terminal: 'T3', gate: 'A14',
        occupiedSeats: ['1A', '2C', '3D', '5A', '5B', '6D', '6E', '7F', '8B', '9C', '10A', '10B', '11E', '13C', '14D', '15A', '16B', '18E', '19F', '20A', '21D']
      },
      {
        id: 'FL-102', type: 'direct', airline: 'Air India Sovereign', code: 'AI-865', aircraft: 'Boeing 787-9 Dreamliner',
        depTime: '13:15', arrTime: '15:35', slot: 'afternoon', durationMins: 140, durationText: '2h 20m',
        stops: 0, baseFare: 5450, priceInsight: 'Typical Fare', baggage: '20 kg Check-in + 8 kg Cabin',
        delayRisk: 'Low Delay Risk', terminal: 'T3', gate: 'B08',
        occupiedSeats: ['1C', '2A', '4D', '5D', '6A', '7B', '8E', '9F', '11A', '12C', '14B', '15E', '17D', '19A', '21B']
      },
      {
        id: 'FL-103', type: 'direct', airline: 'IndiGo Prime', code: '6E-2104', aircraft: 'Airbus A321neo',
        depTime: '19:40', arrTime: '21:50', slot: 'evening', durationMins: 130, durationText: '2h 10m',
        stops: 0, baseFare: 4480, priceInsight: 'Low Fare vs 30-day avg', baggage: '15 kg Check-in + 7 kg Cabin',
        delayRisk: 'Low Delay Risk', terminal: 'T2', gate: 'C04',
        occupiedSeats: ['1D', '2B', '5E', '6A', '7C', '8D', '10F', '12A', '13B', '16D', '18A', '20C', '22E']
      },
      {
        id: 'SP-201', type: 'split', airline: 'IndiGo Prime + Vistara Atelier', code: '6E-502 → UK-612',
        aircraft: 'A320neo + A320neo', via: 'BLR', transferType: 'same-airport',
        layoverText: '2h 25m layover at BLR (Same Airport • Through-checked baggage)', riskRating: 'Safe Buffer',
        depTime: '06:45', arrTime: '12:55', slot: 'morning', durationMins: 370, durationText: '6h 10m',
        stops: 1, baseFare: 4120, priceInsight: 'Low Fare vs 30-day avg', baggage: '15 kg (Leg 1) / 15 kg (Leg 2)',
        delayRisk: 'Safe Buffer', terminal: 'T1', gate: 'D11',
        occupiedSeats: ['1A', '3C', '5B', '6A', '7E', '9D', '11B', '14A', '17C', '20F']
      },
      {
        id: 'SP-202', type: 'split', airline: 'Air India Sovereign + IndiGo Prime', code: 'AI-409 → 6E-882',
        aircraft: 'A321 + A320neo', via: 'HYD / T1→T2', transferType: 'different-airport',
        layoverText: '1h 35m Self-Transfer (45m Ground Transit + Re-check)', riskRating: 'Tight Connection',
        depTime: '15:10', arrTime: '20:45', slot: 'afternoon', durationMins: 335, durationText: '5h 35m',
        stops: 1, baseFare: 3890, priceInsight: 'Low Fare vs 30-day avg',
        baggage: '20 kg (Leg 1) / 15 kg (Leg 2) • 15 kg limit applies', delayRisk: 'Tight Connection',
        terminal: 'T2', gate: 'E03', occupiedSeats: ['2D', '4A', '5E', '8A', '10C', '13D', '15B', '19C']
      }
    ];

    let USER_TRIPS = [
      {
        journeyRef: 'SKY-99210', isSplit: false, pnrs: ['UK84K9'], airline: 'Vistara Atelier',
        flightNo: 'UK-945', origin: 'DEL', dest: 'BOM', date: '14 Dec 2026', depTime: '08:30',
        arrTime: '10:45', seats: ['12A', '12B'], cabin: 'Economy', status: 'Confirmed', checkedIn: true,
        terminal: 'T3', gate: 'A14', totalPaid: 11564
      },
      {
        journeyRef: 'SKY-77412', isSplit: true, pnrs: ['6E41M2', 'UK90P7'],
        airline: 'IndiGo Prime + Vistara Atelier (Split-Ticket)', flightNo: '6E-502 / UK-612',
        origin: 'DEL', dest: 'GOI', date: '22 Dec 2026', depTime: '07:15', arrTime: '13:10',
        seats: ['8C', '8D'], cabin: 'Economy', status: 'Confirmed', checkedIn: false,
        terminal: 'T1', gate: 'B04', totalPaid: 9840
      }
    ];

    let ADMIN_FLIGHTS = [
      { id: 'FL-101', code: 'UK-945', airline: 'Vistara Atelier', aircraft: 'A320neo (124 Seats)', route: 'DEL → BOM', booked: 106, capacity: 124, status: 'Scheduled', fare: 4900 },
      { id: 'FL-102', code: 'AI-865', airline: 'Air India Sovereign', aircraft: 'B787-9 (256 Seats)', route: 'DEL → BOM', booked: 218, capacity: 256, status: 'Scheduled', fare: 5450 },
      { id: 'FL-103', code: '6E-2104', airline: 'IndiGo Prime', aircraft: 'A321neo (180 Seats)', route: 'DEL → GOI', booked: 162, capacity: 180, status: 'Scheduled', fare: 4480 },
      { id: 'FL-104', code: 'UK-819', airline: 'Vistara Atelier', aircraft: 'A320neo (124 Seats)', route: 'BLR → DXB', booked: 111, capacity: 124, status: 'Scheduled', fare: 14200 }
    ];

    let GATE_MANIFEST = [
      { name: 'Aarav Rao', pnr: 'UK84K9', seat: '12A', status: 'Boarded' },
      { name: 'Meera Rao', pnr: 'UK84K9', seat: '12B', status: 'Checked-In' },
      { name: 'Kabir Verma', pnr: 'UK31Z8', seat: '4A', status: 'Checked-In' },
      { name: 'Ananya Sen', pnr: 'UK72L1', seat: '9F', status: 'Checked-In' }
    ];

    let currentSplitMode = 'all';
    let currentSort = 'smart';
    let currentTimeFilter = 'all';
    let maxPriceFilter = 25000;
    let activeFlightForBooking = null;
    let selectedSeats = [];
    let holdSecondsRemaining = 599;
    let holdTimerInterval = null;
    let pendingCancelFlightId = null;

    window.onload = function () {
      if (window.lucide && typeof window.lucide.createIcons === 'function') { window.lucide.createIcons(); }
      runFlightSearch();
      renderMyTrips();
      renderAdminDashboard();
      renderExecutiveCalendar();

      document.addEventListener('click', (e) => {
        if (!e.target.closest('#origin-input') && !e.target.closest('#origin-dropdown')) {
          document.getElementById('origin-dropdown').classList.add('hidden');
        }
        if (!e.target.closest('#dest-input') && !e.target.closest('#dest-dropdown')) {
          document.getElementById('dest-dropdown').classList.add('hidden');
        }
      });
    };

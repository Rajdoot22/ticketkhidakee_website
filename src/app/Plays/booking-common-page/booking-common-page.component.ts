import {
    ChangeDetectorRef,
    Component,
    ElementRef,
    HostListener,
    NgZone,
    ViewChild,
} from '@angular/core';
import { NgForm } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { ApiService } from 'src/app/Services/api.service';
import { CommonFunctionService } from 'src/app/Services/CommonFunctionService';
declare const bootstrap: any; // Declare bootstrap variable
declare var Razorpay: any;
import Konva from 'konva';
import { DatePipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import * as QRCode from 'qrcode';
import { Location } from '@angular/common';
import { environment } from 'src/app/environment';
import { ReCaptcha2Component } from 'ngx-captcha';
import { ThemeService } from 'src/app/Services/theme.service';
import { unescape } from 'querystring';


declare var Tugoz: any;

@Component({
    selector: 'app-booking-common-page',
    templateUrl: './booking-common-page.component.html',
    styleUrls: ['./booking-common-page.component.scss']
})
export class BookingCommonPageComponent {

    seatJsonData: any;
    @ViewChild('stageContainer', { static: false }) stageContainer!: ElementRef;
    @ViewChild('closelogin') closelogin!: ElementRef;

    @ViewChild('seatLayoutContainer', { static: false }) seatLayoutContainerRef!: ElementRef;
    konvaStageInstance!: Konva.Stage;
    konvaLayoutData: any;
    public commonFunction = new CommonFunctionService();
    availability: { [section: string]: number } = {};
    isFailureProcessing = false;
    private subs: Subscription[] = [];

    constructor(
        private changeDetectorRef: ChangeDetectorRef,
        private el: ElementRef,
        public location: Location,
        private route: ActivatedRoute,
        private toastr: ToastrService,
        private apiService: ApiService,
        private router: Router,
        private userService: CommonFunctionService,
        private datepipe: DatePipe,
        private zone: NgZone,
        private themeService: ThemeService
    ) {
        this.playName = this.route.snapshot.paramMap.get('playname') || '';
        this.playId = this.route.snapshot.paramMap.get('id') || '';
        this.playtype = this.route.snapshot.paramMap.get('playtype') || '';
        const today = new Date();
        this.currentMonth = today.getMonth(); // This should be 0-11
        this.currentYear = today.getFullYear();
    }
    isDark = false;
    IS_EXTRA_INFO_REQUIRED = false;
    bookingFlagDetails: any = [];
    loadBookingFlag: boolean = false;
    selectedcategoryId: any;
    countdown1: number = 15;
    intervalId: any;
    eventID: any;
    memberId: any;
    userID: any = this.userService.getUserId();
    sectionUpdateSub!: Subscription;
    ticketReleaseSub!: Subscription;
    BOOKING_DATE_START: any;
    BOOKING_DATE_END: any;
    CHECK_DATE_START: any;
    EARLY_ACCESS_DATE: any;
    SESSION_ID = ''
    disabledfor5sec = 10;
    groupedSeats2: any[] = [];

    private clearSessionId(): void {
        this.SESSION_ID = '';
        sessionStorage.removeItem('sessionid');
    }
    private cleanupTabUuid(): void {
        const tabUuid = sessionStorage.getItem('TAB_UUID');
        if (!tabUuid) return;
        const TAB_UUID_KEY = 'all_open_tabs';
        try {
            const list = JSON.parse(localStorage.getItem(TAB_UUID_KEY) || '[]');
            if (Array.isArray(list)) {
                const next = list.filter((id: string) => id !== tabUuid);
                if (next.length > 0) {
                    localStorage.setItem(TAB_UUID_KEY, JSON.stringify(next));
                } else {
                    localStorage.removeItem(TAB_UUID_KEY);
                }
            }
        } catch {
            // If storage is corrupted, just reset it.
            localStorage.removeItem(TAB_UUID_KEY);
        }
    }
    private isPageUnloading = false;
    private clearSessionIdOnUnload = false;
    private stopAllTimers(): void {
        this.clearTimer();
        this.stopTimer();
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        if (this.interval2) {
            clearInterval(this.interval2);
            this.interval2 = null;
        }
    }
    ngAfterViewInit(): void {

        this.tugozInstance = new Tugoz(125, false, 'tugoz-container');


        // if (sessionStorage.getItem('preload') != undefined && sessionStorage.getItem('preload') != null) {
        // this.tugozInstance.embed(sessionStorage.getItem('preload'));
        // const el = document.querySelector('.overlay') as HTMLElement;
        // if (el) el.style.display = 'none';
        // }

        this.themeService.isDarkMode$().subscribe((dark) => {
            this.isDark = dark;

        });

    }

    isMobileScreens: Boolean = false;
    @HostListener('window:beforeunload', ['$event'])
    onBeforeUnload(event: BeforeUnloadEvent) {
        this.isPageUnloading = true;
        let sessionId = sessionStorage.getItem('sessionid') || this.SESSION_ID;
        if (!sessionId) {
            sessionId = this.generateTabSessionId();
            this.SESSION_ID = sessionId;
        }
        if (this.activeStep === 4) {

            const data = JSON.stringify({

                SEAT_NUMBERS: this.allpayyload?.SEAT_NUMBERS,
                HOSTING_TYPE: this.Hoisting_Type,
                RESERVATION_MODE: this.selectedVenue.RESERVATION_MODE,
                EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                TEMP_UNIQUE_ID: localStorage.getItem('deviceId'),
                SESSION_ID: sessionId,
                BENEFIT_APPLY: this.BENEFIT_APPLY,
                TEMP_HOLD_ID: this.TEMP_HOLD_ID,
                IS_PLAN_USED: !!this.selectedmembership?.ID,
                PLAN_ID:
                    this.selectedmembership?.ID != undefined &&
                        this.selectedmembership?.ID != ''
                        ? this.selectedmembership.ID
                        : null,
                MEMBER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                ...this.allpayyload,

            });

            sessionStorage.setItem('relase', data);
            sessionStorage.setItem('active', '4');


            if (this.coupanapplies == true) {
                var payload =
                    JSON.stringify({
                        "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                        "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                        SESSION_ID: sessionId,
                        COUPON_CODE: this.applycode,
                        MEMBER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                        EVENT_DETAIL_ID: this.bookingMeta?.ID,
                        VENUE_ID: this.selectedVenue.id,
                        EVENT_ID: this.eventID,
                        CATEGORY_ID: this.selectedcategoryId,
                        CITY_ID: this.selectedVenue.CITY_ID
                    });
                sessionStorage.setItem('relasecoupon', payload);
            } else {
                sessionStorage.setItem('relasecoupon', '');
            }
        }
        if (this.activeStep === 3) {

            const data = JSON.stringify({

                EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                TEMP_UNIQUE_ID: localStorage.getItem('deviceId'),
                SESSION_ID: sessionId,
                IS_PLAN_USED: !!this.selectedmembership?.ID,
                PLAN_ID:
                    this.selectedmembership?.ID != undefined &&
                        this.selectedmembership?.ID != ''
                        ? this.selectedmembership.ID
                        : null,


            });

            sessionStorage.setItem('release2', data);
            sessionStorage.setItem('active2', '3');
        }

        if (this.clearSessionIdOnUnload) {
            this.clearSessionId();
            this.cleanupTabUuid();
        }
    }
    ngOnInit() {
        let deviceId = localStorage.getItem('deviceId');

        // If not found, generate one
        if (deviceId == undefined || deviceId == null || deviceId == '' || deviceId == ' ') {
            deviceId = this.apiService.generateUUID();
            if (deviceId != undefined && deviceId != null && deviceId != '' && deviceId != ' ')
                localStorage.setItem('deviceId', deviceId);
        }

        // console.log(new Date());
        // this.SCREEN_MASTER.LAYOUT_JSON = this.jsonDaTA
        this.memberId = localStorage.getItem('memberId');
        this.userID = this.memberId;

        var cachedCategory = localStorage.getItem('selectedCategory');
        if (cachedCategory == 'Member' || cachedCategory == 'blog' || cachedCategory == '') {
            cachedCategory = localStorage.getItem('selectedCategory11');
            localStorage.setItem(
                'selectedCategory',
                cachedCategory || ''
            );
        }
        if (cachedCategory) {
            if (cachedCategory?.toString().trim() != '' && !isNaN(Number(cachedCategory))) {
                this.selectedcategoryId = Number(cachedCategory);
            } else {
                this.selectedcategoryId = cachedCategory;
            }
            // this.selectedcategoryId = cachedCategory;
        }

        this.route.params.subscribe((params) => {
            this.eventID = params['id'];
            window.scrollTo({ top: 0, behavior: 'smooth' });

            // this.categoryService.selectedCategory$.subscribe((category) => {
            // if (category) {

            // if (category?.toString().trim() != '' && !isNaN(Number(category))) {
            // this.selectedcategoryId = Number(category);
            // } else {
            // this.selectedcategoryId = category;
            // }

            // }
            // });

            if (this.selectedcategoryId && this.eventID && sessionStorage.getItem('hostingType') != undefined && sessionStorage.getItem('hostingType') != null) {
                const id = this.generateTabSessionId();
                this.SESSION_ID = id;
                var wrongdata = sessionStorage.getItem('wrongdata') != undefined && sessionStorage.getItem('wrongdata') != null ? sessionStorage.getItem('wrongdata') : 'n';
                if (sessionStorage.getItem('active') == '4' && wrongdata != 'y') {
                    var dataaa: any = sessionStorage.getItem('relase') != undefined && sessionStorage.getItem('relase') != null ? JSON.parse(sessionStorage.getItem('relase')!) : '';
                    var coupondataaa: any = sessionStorage.getItem('relasecoupon') != undefined && sessionStorage.getItem('relasecoupon') != null && sessionStorage.getItem('relasecoupon') != '' ? JSON.parse(sessionStorage.getItem('relasecoupon')!) : '';
                    if (coupondataaa != undefined && coupondataaa != null && coupondataaa != '') {
                        this.apiService.removeCouponDATAwithoutcalulation(coupondataaa).subscribe({
                            next: (successCode: any) => {
                                sessionStorage.removeItem('relasecoupon');
                            }, error: (err) => {
                                sessionStorage.removeItem('relasecoupon');
                            }
                        });
                    }
                    if (dataaa != undefined && dataaa != null && dataaa != '') {
                        this.apiService.seatReleaseWithoutJson(dataaa).subscribe({
                            next: (successCode: any) => {
                                sessionStorage.removeItem('relase');
                                sessionStorage.removeItem('active');
                                this.getBookingFlagList(this.eventID, this.selectedcategoryId);
                            }, error: (err) => {
                                sessionStorage.removeItem('relase');
                                sessionStorage.removeItem('active');
                                this.getBookingFlagList(this.eventID, this.selectedcategoryId);
                            }
                        });

                        if (dataaa.IS_PLAN_USED == true)
                            this.apiService
                                .removeSelectedPlan(
                                    dataaa.EVENT_TICKET_BOOKING_ID, this.userID, dataaa.PLAN_ID, localStorage.getItem('deviceId'), dataaa.SESSION_ID
                                )
                                .subscribe((data) => {
                                    if (data['code'] == 200) {
                                    }
                                })
                    } else {
                        sessionStorage.removeItem('relase');
                        sessionStorage.removeItem('active');
                        this.getBookingFlagList(this.eventID, this.selectedcategoryId);
                    }
                } else if (sessionStorage.getItem('active2') == '3') {
                    var dataaa2: any = sessionStorage.getItem('release2') != undefined && sessionStorage.getItem('release2') != null ? JSON.parse(sessionStorage.getItem('release2')!) : '';

                    if (dataaa2 != undefined && dataaa2 != null && dataaa2 != '' && dataaa2.PLAN_ID != null && dataaa2.IS_PLAN_USED == true) {

                        this.apiService
                            .removeSelectedPlan(
                                dataaa2.EVENT_TICKET_BOOKING_ID, this.userID, dataaa2.PLAN_ID, localStorage.getItem('deviceId'), dataaa2.SESSION_ID
                            )
                            .subscribe((data) => {
                                sessionStorage.removeItem('relase');
                                sessionStorage.removeItem('active');
                                sessionStorage.removeItem('release2');
                                sessionStorage.removeItem('active2');
                                this.getBookingFlagList(this.eventID, this.selectedcategoryId);
                            })
                    } else {
                        sessionStorage.removeItem('relase');
                        sessionStorage.removeItem('active');
                        sessionStorage.removeItem('release2');
                        sessionStorage.removeItem('active2');
                        this.getBookingFlagList(this.eventID, this.selectedcategoryId);
                    }
                } else {
                    sessionStorage.removeItem('relase');
                    sessionStorage.removeItem('active');
                    sessionStorage.removeItem('release2');
                    sessionStorage.removeItem('active2');
                    this.getBookingFlagList(this.eventID, this.selectedcategoryId);
                }


            } else {

                const locationState: any = this.location.getState();
                if (locationState?.navigationId > 1) {
                    this.location.back();
                } else {

                    this.router.navigate(['/home'], { replaceUrl: true });
                }

            }
        });

        // this.generateDates();
        // if (this.dates.length > 0) {
        //     this.selectDate(this.dates[0].fullDate);
        // }

        // this.startTimerIfStep4();
        this.isMobile = this.apiService.isMobileDevice();
        this.isMobileScreens = this.apiService.isMobileDevice2();
        // this.renderCalendar();
        this.el.nativeElement.style.touchAction = 'none';
        // ngOnInit(): void {
        // this.seatLayoutDrawerTitleTemplate = 'Layout for ' + this.VENUE_DATA.VENUE_NAME + ' ( Charted )';

        // this.SCREEN_MASTER = this.data;

        this.theatreId = 1;
        // this.api.getCityMaster(0, 0, '', '', ' AND STATUS = 1').subscribe((data) => {
        // if (data['code'] == 200) {
        // this.city = data['data'];
        // }
        // }, (err) => {
        // this.message.error("Server not found", '');
        // });
        this.getLayoutNames();
        // }
        // this.newDate = new Date();


        // this.socketService.getPong().subscribe((update: any) => {
        // if (update.status == 'booked' && update.EVENT_TICKET_BOOKING_ID == this.bookingMeta?._id)
        // this.updateSeatLayout(update.seatId);

        // });

        this.clearTimer();


    }

    updateSeatLayout(seats: string) {
        var seatsindex2: any = seats.split(',');

        for (var o = 0; o < seatsindex2.length; o++) {
            var seatsindex: any = seatsindex2[o].split('-');

            this.SCREEN_MASTER.LAYOUT_JSON[seatsindex[0]]['R'][seatsindex[1]]['ST'][seatsindex[2]]['IB'] = true;
        }

    }


    // newDate: any;
    // ngAfterViewInit() {
    // this.loadLayout();
    // }
    // loadLayout() {
    // this.http.get('assets/chartedJSON.json').subscribe((data) => {
    // this.konvaLayoutData = data;
    // this.tryRenderStage();
    // });
    // }

    selectedSeats = new Set<string>(); // store seat names or IDs

    currentStepTitle = 'Venue'; // initial title
    stepTitles: any = {
        1: 'Select Venue',
        2: 'Select Date & Time',
        3: 'Choose Ticket',
        4: 'Review & Proceed to Pay',
        5: 'Ticket',
    };
    dates: { display: string; fullDate: Date }[] = [];
    times: any[] = [];
    selectedDate: Date | null = null;
    selectedTime: any | null = null;
    private availableShowTimes: { [key: string]: string[] } = {};

    generateDates() {
        this.dates = [];
        const today = new Date();
        for (let i = 0; i < 7; i++) {
            const date = new Date(today);
            date.setDate(today.getDate() + i);

            const displayOptions: Intl.DateTimeFormatOptions = {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
            };
            const displayDateString = new Intl.DateTimeFormat(
                'en-US',
                displayOptions
            ).format(date);

            this.dates.push({
                display: displayDateString,
                fullDate: date,
            });
        }
    }

    //------------------------------------- step 1 ------------------------------------- //

    activeStep: number = 1; // Start at step 1
    selectedCity = 'Pune';
    selectedVenue: any = {};
    cities: string[] = []; // Populated from API response
    cityExpanded: { [key: string]: boolean } = {};

    venues: any = [];

    isMultipleVenues: boolean = false;
    isMultipleDates: boolean = false;
    isMultipleTime: boolean = false;
    eventname: any;
    EVENT_SCHEDULE_ID: any
    eventShortCode: any
    eventImage: any

    selectedshowdate: any
    selectecshowtime: any
    USER_RESERVED_TICKET_COUNT: any
    VENUE_STATE_ID_new: any
    dummylayoutforcharted: any
    EVENT_AGE_GROUP: any
    TERMS_CONDITIONS: any;
    CHARTED_AVAILABLE_FOR_BOOKING = 0;
    is_event_heavy = false;
    position = 0;
    BOOKING_PERCENTAGE = '';
    LAST_WAITING_POSITION = 0;
    QUEUE_ID: any = '';
    referesh() {
        if (this.activeStep >= 2) {
            this.getDataForBooking(this.eventscheduleid);
        } else {
            this.getBookingFlagList(this.eventID, this.selectedcategoryId);
        }
    }
    getBookingFlagList(eventId: any, categoryId: any) {
        this.loadBookingFlag = true;
        const filter = '';
        var PUBLISH_FOR_GUEST1: any = localStorage.getItem('IS_GUEST');
        var PUBLISH_FOR_GUEST: boolean = false;
        if (PUBLISH_FOR_GUEST1 == true || PUBLISH_FOR_GUEST1 == 'true') {
            PUBLISH_FOR_GUEST = true;
        } else {
            PUBLISH_FOR_GUEST = false;
        }
        var HOISTING_TYPE: any = '';
        if (sessionStorage.getItem('hostingType') == 'N') {

        } else {
            HOISTING_TYPE = sessionStorage.getItem('hostingType');
        }
        this.IS_QUEUE_ENABLED = false;
        this.QUEUE_ID = sessionStorage.getItem('queuenumber') && sessionStorage.getItem('queuenumber') !== '' ? sessionStorage.getItem('queuenumber') : null;
        this.apiService
            .getBookingFlagDetails(0, 0, '', '', filter, eventId, categoryId, PUBLISH_FOR_GUEST, this.SESSION_ID, HOISTING_TYPE, this.QUEUE_ID && this.QUEUE_ID !== '' ? this.QUEUE_ID : null)
            .subscribe(
                (data) => {
                    this.is_event_heavy = false;
                    clearInterval(this.interval2);
                    if (data?.code == 200 && data?.data) {
                        const bookingData = data.data;
                        this.IS_QUEUE_ENABLED = data.data.IS_QUEUE_ENABLED;
                        if (this.IS_QUEUE_ENABLED) {
                            this.QUEUE_ID = data.data.RECORD_ID ?? '';
                            // console.log('QUEUE_ID set to:', this.QUEUE_ID);
                            sessionStorage.setItem('queuenumber', this.QUEUE_ID ? this.QUEUE_ID.toString() : '');
                        }
                        if (this.memberId && bookingData?.IS_MEMBER == 1) {
                            localStorage.setItem('IS_MEMBER', 'M');
                        } else {
                            localStorage.setItem('IS_MEMBER', 'N');
                        }
                        this.Hoisting_Type = data.data.HOSTING_TYPE;
                        this.IS_EXTRA_INFO_REQUIRED = data.data.IS_EXTRA_INFO;
                        if (this.IS_EXTRA_INFO_REQUIRED) {
                            this.getextraInfo(data.data.EXTRA_INFORMATION)

                        }
                        const isMultipleVenues = bookingData?.IS_MULTIPLE_VENUES;
                        const isMultipleDates = bookingData?.IS_MULTIPLE_DATES;
                        const isMultipleTime = bookingData?.IS_MULTIPLE_TIME;
                        this.isMultipleVenues = isMultipleVenues;
                        this.isMultipleDates = isMultipleDates;
                        this.isMultipleTime = isMultipleTime;

                        this.eventname = bookingData?.EVENT_NAME;
                        this.eventID = bookingData?.EVENT_ID;
                        this.eventImage = bookingData?.EVENT_IMAGE;
                        this.eventShortCode = bookingData?.EVENT_SHORT_CODE;
                        this.EVENT_AGE_GROUP = bookingData?.EVENT_AGE_GROUP;
                        this.TERMS_CONDITIONS = bookingData?.EVENT_TERMS_CONDITIONS;
                        var mainEventsTerms = sessionStorage.getItem('cleanedTerms');
                        if (mainEventsTerms != undefined && mainEventsTerms != null && mainEventsTerms != '' && mainEventsTerms != 'null') {
                            // Merge both, keeping mainEventsTerms first and removing duplicates
                            const termsArray = [
                                ...(mainEventsTerms ? JSON.parse(mainEventsTerms) : []),
                                ...(this.TERMS_CONDITIONS ? this.TERMS_CONDITIONS : [])
                            ];

                            this.TERMS_CONDITIONS = [...new Set(termsArray)];

                        }
                        // Reset all data
                        this.venues = [];
                        this.cities = [];
                        this.cityExpanded = {};
                        this.dates = [];
                        this.availableShowTimes = {};
                        this.selectedDate = null;
                        this.selectedTime = null;

                        // Condition 1: Multiple Venues + Dates + Time
                        if (isMultipleVenues) {
                            this.activeStep = 1;

                            // bookingData.VENUE_CITIES.forEach(
                            //     (cityBlock: any, index: number) => {
                            //         const cityName = cityBlock.CITY_NAME;
                            //         this.cities.push(cityName);
                            //         this.cityExpanded[cityName] = bookingData.VENUE_CITIES.length == 1 ? true : false;

                            //         cityBlock.VENUES.forEach((venue: any) => {
                            //             this.venues.push({
                            //                 id: venue.VENUE_ID,
                            //                 name: venue.DISPLAY_NAME,
                            //                 HOSTING_TYPE: venue.HOSTING_TYPE,
                            //                 address: venue.ADDRESS_DETAILS,
                            //                 city: cityName,
                            //                 venueShortCode: venue.VENUE_SHORT_CODE,
                            //                 SCREEN_TYPE: venue.SCREEN_TYPE,
                            //                 date: venue.EARLIEST_SHOW_DATE,
                            //                 time: venue.EARLIEST_SHOW_TIME,
                            //                 latitude: parseFloat(venue.LATITUDE),
                            //                 longitude: parseFloat(venue.LONGITUDE),
                            //                 mapLink: `https://www.google.com/maps?q=${venue.LATITUDE},${venue.LONGITUDE}`,
                            //                 VENUE_STATE_ID: venue.VENUE_STATE_ID,
                            //                 CITY_ID: venue.CITY_ID,
                            //                 LOAD_FROM_TUGOZ: venue.LOAD_FROM_TUGOZ,
                            //                 TUGOZ_LAYOUT_ID: venue.TUGOZ_LAYOUT_ID,
                            //                 IS_MULTIPLE_DATE_VENUE: venue.IS_MULTIPLE_DATE_VENUE
                            //             });
                            //         });
                            //     }
                            // );

                            // Sort cities by their earliest venue show
                            const sortedCities = [...bookingData.VENUE_CITIES].sort((a: any, b: any) => {
                                const aDt = getEarliestDt(a.VENUES);
                                const bDt = getEarliestDt(b.VENUES);
                                return aDt < bDt ? -1 : aDt > bDt ? 1 : 0;
                            });
                            sortedCities.forEach((cityBlock: any, index: number) => {
                                const cityName = cityBlock.CITY_NAME;
                                this.cities.push(cityName);
                                this.cityExpanded[cityName] = bookingData.VENUE_CITIES.length == 1 ? true : false;
                                // Sort venues within the city by earliest show
                                const sortedVenues = [...cityBlock.VENUES].sort((a: any, b: any) => {
                                    const aDt = `${a.EARLIEST_SHOW_DATE} ${to24Hour(a.EARLIEST_SHOW_TIME)}`;
                                    const bDt = `${b.EARLIEST_SHOW_DATE} ${to24Hour(b.EARLIEST_SHOW_TIME)}`;
                                    return aDt < bDt ? -1 : aDt > bDt ? 1 : 0;
                                });
                                sortedVenues.forEach((venue: any) => {
                                    this.venues.push({
                                        id: venue.VENUE_ID,
                                        name: venue.DISPLAY_NAME,
                                        HOSTING_TYPE: venue.HOSTING_TYPE,
                                        address: venue.ADDRESS_DETAILS,
                                        city: cityName,
                                        venueShortCode: venue.VENUE_SHORT_CODE,
                                        SCREEN_TYPE: venue.SCREEN_TYPE,
                                        date: venue.EARLIEST_SHOW_DATE,
                                        time: venue.EARLIEST_SHOW_TIME,
                                        latitude: parseFloat(venue.LATITUDE),
                                        longitude: parseFloat(venue.LONGITUDE),
                                        mapLink: `https://www.google.com/maps?q=${venue.LATITUDE},${venue.LONGITUDE}`,
                                        VENUE_STATE_ID: venue.VENUE_STATE_ID,
                                        CITY_ID: venue.CITY_ID,
                                        LOAD_FROM_TUGOZ: venue.LOAD_FROM_TUGOZ,
                                        TUGOZ_LAYOUT_ID: venue.TUGOZ_LAYOUT_ID,
                                        IS_MULTIPLE_DATE_VENUE: venue.IS_MULTIPLE_DATE_VENUE
                                    });
                                });
                            });
                            if (this.cities.length > 0) {
                                this.selectedCity = this.cities[0];
                            }
                            //
                            this.loadBookingFlag = false;

                        }

                        //Condition 2: Only Dates || Time (no venues)
                        else if (isMultipleDates || isMultipleTime) {
                            this.activeStep = 2;
                            //


                            const venuName = bookingData.DISPLAY_NAME;
                            const venuID = bookingData.VENUE_ID;

                            const venueShortCode = bookingData.VENUE_SHORT_CODE;
                            //

                            if (venuName) {
                                this.selectedVenue['name'] = venuName;
                                this.selectedVenue['id'] = venuID;
                                this.selectedVenue['venueShortCode'] = venueShortCode;
                                this.selectedVenue['VENUE_STATE_ID'] = bookingData.VENUE_STATE_ID;
                                this.selectedVenue['CITY_ID'] = bookingData.CITY_ID;
                                this.selectedVenue['CITY_NAME'] = bookingData?.CITY_NAME;
                                this.selectedVenue['SCREEN_TYPE'] = bookingData?.SCREEN_TYPE;
                                this.SCREEN_TYPE = bookingData?.SCREEN_TYPE;
                            }


                            const scheduleArray = bookingData.SCHEDULE_BY_DATE;
                            this.commonShowDataTimeLogic(scheduleArray);
                            this.loadBookingFlag = false;

                        } else {
                            this.bookingMeta = bookingData;
                            this.bookingMeta['ID'] = bookingData.ID;
                            this.selectedTime = this.to12HourFormat(bookingData?.SHOW_TIME);
                            this.selectedVenue['name'] = bookingData?.DISPLAY_NAME;
                            this.selectedVenue['id'] = bookingData?.VENUE_ID;
                            this.selectedVenue['venueShortCode'] = bookingData?.VENUE_SHORT_CODE;
                            this.selectedVenue['VENUE_STATE_ID'] = bookingData?.VENUE_STATE_ID;
                            this.selectedVenue['SCREEN_TYPE'] = bookingData?.SCREEN_TYPE;
                            this.selectedVenue['RESERVATION_MODE'] = bookingData?.RESERVATION_MODE;
                            this.selectedVenue['VENUE_RESERVED_SEATS'] = Number(bookingData?.VENUE_RESERVED_SEATS) || 0;
                            this.BOOKING_DATE_START = bookingData?.BOOKING_DATE_START;
                            this.BOOKING_DATE_END = bookingData?.BOOKING_DATE_END;
                            this.CHECK_DATE_START = bookingData?.CHECK_DATE_START;
                            this.EARLY_ACCESS_DATE = bookingData?.EARLY_ACCESS_DATE;
                            this.SCREEN_TYPE = bookingData?.SCREEN_TYPE;
                            this.USER_RESERVED_TICKET_COUNT = bookingData?.USER_RESERVED_TICKET_COUNT || 0;
                            this.selectedVenue['CITY_ID'] = bookingData?.CITY_ID;
                            this.selectedVenue['CITY_NAME'] = bookingData?.CITY_NAME;
                            this.selectedDate = bookingData?.SHOW_DATE;
                            this.EVENT_SCHEDULE_ID = bookingData?.EVENT_SCHEDULE_ID;







                            if (this.bookingMeta?.LOAD_FROM_TUGOZ == true) {
                                this.tugozid = this.bookingMeta?.TUGOZ_LAYOUT_ID == null ? 0 : Number(this.bookingMeta?.TUGOZ_LAYOUT_ID);
                                // console.log(sessionStorage.getItem('preload') != this.tugozid);
                                // if (sessionStorage.getItem('preload') != this.tugozid)
                                this.tugozInstance.embed(this.tugozid);
                                // console.log('here', this.tugozInstance);

                                this.istugoz = true;

                                this.loadBookingFlag = false;
                                this.loadBookingFlag2 = true;
                                this.activeStep = 3;
                                setTimeout(() => {
                                    // const div = document.getElementById('c'+this.tugozid);
                                    // if (div) {
                                    if (this.istugoz) {
                                        // this.loadTugozScript();
                                        this.openTugoz();
                                    } else {
                                        this.closeTugoz();
                                    }
                                    // startTugoz(this.tugozid);
                                    // } else {

                                    // }


                                }, 100);

                                // setTimeout(() => {
                                // this.loadBookingFlag2 = false;
                                // }, 3000);

                            } else {
                                if (this.Hoisting_Type == 'U') {
                                    if (bookingData?.AVAILABLE_FOR_BOOKING == 0) {
                                        const modal = new bootstrap.Modal(document.getElementById('selectSeatCountModalformodelll')!);
                                        modal.show();
                                    }
                                    const venuName = bookingData.DISPLAY_NAME;
                                    const venuID = bookingData.VENUE_ID;
                                    const venueShortCode = bookingData.VENUE_SHORT_CODE;

                                    if (venuName) {
                                        this.selectedVenue['name'] = venuName;
                                        this.selectedVenue['id'] = venuID;
                                        this.selectedVenue['venueShortCode'] = venueShortCode;
                                        this.selectedVenue['VENUE_STATE_ID'] = bookingData.VENUE_STATE_ID;
                                        this.selectedVenue['CITY_ID'] = bookingData.CITY_ID;
                                        this.selectedVenue['CITY_NAME'] = bookingData?.CITY_NAME;
                                        this.selectedVenue['SCREEN_TYPE'] = bookingData?.SCREEN_TYPE;

                                    }


                                    const filteredSeats = JSON.parse(
                                        bookingData?.SEAT_LAYOUT_JSON || '[]'
                                    );
                                    const seatData = filteredSeats.filter((item: any) =>
                                        (item.IS_DELETE == 1 || item.IS_DELETE == true) ||
                                            (item.IS_WEB_HIDE == 1 || item.IS_WEB_HIDE == true)
                                            ? false
                                            : true
                                    );
                                    seatData.sort((a: any, b: any) => Number(a.SEAT_PRICE) - Number(b.SEAT_PRICE));

                                    this.activeStep = 3;

                                    this.tickets = seatData.map((seat: any) => ({
                                        id: seat._id,
                                        NAME: seat.SEAT_TYPE_NAME,
                                        PRICE: Number(seat.SEAT_PRICE),
                                        QTY: 0,
                                        CAPACITY: Number(seat.CAPACITY || 0),
                                        BOOKED: 0,
                                        AVAILABLE: Number(seat.AVAILABLE_SEATS || 0) - Number(seat.TOTAL_BOOKED || 0),
                                        PLAN_SEATS: Number(seat.PLAN_SEATS || 0) - Number(seat.PLAN_BOOKED || 0),
                                        REGULAR_SEATS: Number(seat.REGULAR_SEATS || 0) - Number(seat.REGULAR_BOOKED || 0),
                                        MAX_TICKETS: Number(seat.MAX_TICKETS || 0),
                                        BOOKING_FEE: Number(seat.BOOKING_FEE || 0),
                                        BOOKING_FEE_TYPE: seat.BOOKING_FEE_TYPE,
                                        TOTAL_BOOKED: Number(seat.TOTAL_BOOKED || 0),
                                        REGULAR_BOOKED: Number(seat.REGULAR_BOOKED || 0),
                                        PLAN_BOOKED: Number(seat.PLAN_BOOKED || 0),
                                        PERCENT_SOLD: (Number(seat.AVAILABLE_SEATS || 0) > 0
                                            ? ((Number(seat.TOTAL_BOOKED || 0) / Number(seat.AVAILABLE_SEATS || 0)) * 100).toFixed(2)
                                            : "0.00"),
                                        PLAN_SEATSss: Number(seat.PLAN_SEATS || 0) - Number(seat.PLAN_BOOKED || 0),
                                        REGULAR_SEATSss: Number(seat.REGULAR_SEATS || 0) - Number(seat.REGULAR_BOOKED || 0),
                                        AVAILABLE_SEATS: Number(seat.AVAILABLE_SEATS || 0),
                                        reveredselectedseat: 0
                                    }));

                                    this.dummytickets = JSON.parse(JSON.stringify(this.tickets));

                                } else if (this.Hoisting_Type == 'S') {
                                    if (bookingData?.AVAILABLE_FOR_BOOKING == 0) {
                                        const modal = new bootstrap.Modal(document.getElementById('selectSeatCountModalformodelll')!);
                                        modal.show();
                                    }
                                    const seatJson = JSON.parse(this.bookingMeta?.SEAT_LAYOUT_JSON || '[]');
                                    this.seatJsonData = seatJson
                                    this.activeStep = 3;
                                    this.changeDetectorRef.detectChanges();

                                    // Wait for the browser to render DOM before accessing native element
                                    setTimeout(() => {
                                        requestAnimationFrame(() => {
                                            this.commonseatdata(seatJson);
                                        });
                                    });
                                }
                                else if (this.Hoisting_Type == 'C') {
                                    this.max_limit = this.bookingMeta?.MAX_LIMIT != undefined && this.bookingMeta?.MAX_LIMIT != null && this.bookingMeta?.MAX_LIMIT != '' ? Number(this.bookingMeta?.MAX_LIMIT) : 10;
                                    this.selectedSeats1 = this.selectedSeats1.map(
                                        (seat: any) => ({
                                            id: seat._id,
                                            NAME: seat.SN,
                                            SUB_SECTION_NAME: seat.SG,
                                            PRICE: Number(seat.SEAT_PRICE),
                                            QTY: 0,
                                            BOOKED: 0, // initialize
                                        })
                                    );
                                    this.activeStep = 3;

                                    // if (bookingData?.AVAILABLE_FOR_BOOKING == 0) {
                                    // const modal = new bootstrap.Modal(
                                    // document.getElementById('selectSeatCountModalformodelll')!
                                    // );
                                    // modal.show();
                                    // } else {
                                    // const modal = new bootstrap.Modal(
                                    // document.getElementById('selectSeatCountModal')!
                                    // );
                                    // modal.show();
                                    // }
                                    if (bookingData?.AVAILABLE_FOR_BOOKING == 0) {
                                        const modal = new bootstrap.Modal(
                                            document.getElementById('selectSeatCountModalformodelll')!
                                        );
                                        modal.show();
                                    } else {
                                        this.CHARTED_AVAILABLE_FOR_BOOKING = bookingData?.AVAILABLE_FOR_BOOKING < this.max_limit ? bookingData?.AVAILABLE_FOR_BOOKING : this.max_limit;
                                        if (!this.selectedSeatModalOpened) {
                                            const modal = new bootstrap.Modal(
                                                document.getElementById('selectSeatCountModal')!
                                            );
                                            modal.show();
                                            this.selectedSeatModalOpened = true;
                                        }


                                        const rawRows = bookingData?.SEAT_LAYOUT_JSON || '[]';
                                        this.SCREEN_MASTER.LAYOUT_JSON =
                                            this.convertWebsiteJsonToAdminFormat(rawRows);
                                        if (
                                            this.SCREEN_MASTER.LAYOUT_JSON[0]['SW'] == undefined ||
                                            this.SCREEN_MASTER.LAYOUT_JSON[0]['SW'] == null
                                        )
                                            this.SCREEN_MASTER.LAYOUT_JSON[0]['SW'] = 200;

                                        if (
                                            this.SCREEN_MASTER.LAYOUT_JSON[0]['SL'] == undefined ||
                                            this.SCREEN_MASTER.LAYOUT_JSON[0]['SL'] == null
                                        )
                                            this.SCREEN_MASTER.LAYOUT_JSON[0]['SL'] =
                                                this.maxWidth / 2 - 100;

                                        this.dummylayoutforcharted = this.SCREEN_MASTER.LAYOUT_JSON;
                                        // console.log(
                                        // this.SCREEN_MASTER.LAYOUT_JSON,
                                        // 'data assigned from hereks'
                                        // );

                                        this.getSectionData();
                                        // let maxWidth = 0;
                                        // this.sectionList = [];
                                        // this.SCREEN_MASTER.LAYOUT_JSON.forEach((section: any) => {
                                        // section.isEditable = false;
                                        // const currentWidth =
                                        // ((section['R'][0]['ST'].length + 1) * 24);
                                        // if (currentWidth > maxWidth) {
                                        // maxWidth = currentWidth;
                                        // }

                                        // this.sectionList.push({
                                        // name: section.SN,
                                        // price: Number(section.SP),
                                        // totalSeats: section.R?.reduce((sum: number, row: any) => {
                                        // const validSeats =
                                        // row.ST?.filter(
                                        // (seat: any) => seat.IB == 'B' && seat.SNA == 0
                                        // ) || [];
                                        // return sum + validSeats.length;
                                        // }, 0),
                                        // });
                                        // });


                                        // this.maxWidth = maxWidth;
                                        // var wrapperEl = document.getElementById('zoom-wrapper');
                                        // var contentEl = document.getElementById('zoom-content');
                                        // setTimeout(() => {

                                        // if (wrapperEl && contentEl) {
                                        // const wrapperWidth = wrapperEl.offsetWidth;
                                        // const contentWidth = contentEl.scrollWidth;
                                        // this.zoomLevel = wrapperWidth > contentWidth ? 1 : wrapperWidth / contentWidth;
                                        // }
                                        // this.translateY = 0;
                                        // }, 1000);
                                    }
                                }

                                if (this.IS_QUEUE_ENABLED == true) {
                                    this.startTimer3();
                                }
                            }
                            // this.startTimerIfStep4();
                            this.loadBookingFlag = false;


                        }
                        this.updateStepTitle();
                        //
                    } else if (data?.code == 202 || data?.code == 300) {
                        this.is_event_heavy = true;
                        this.loadBookingFlag = false;
                        this.position = Number(data.position)
                        this.BOOKING_PERCENTAGE = data.BOOKING_PERCENTAGE;
                        // this.LAST_WAITING_POSITION = data.LAST_WAITING_POSITION;
                        this.N_EVENT_SCHEDULE_ID = data.EVENT_SCHEDULE_ID;
                        this.N_EVENT_ID = data.EVENT_ID;
                        this.QUEUE_ID = data.RECORD_ID ?? '';
                        sessionStorage.setItem('queuenumber', this.QUEUE_ID ? this.QUEUE_ID.toString() : '');
                        this.SESSION_ID = data.SESSION_KEY;
                        // console.log('data=>', data);
                        sessionStorage.setItem('sessionid', this.SESSION_ID);
                        this.eventname = sessionStorage.getItem('eventname');
                        this.eventImage = sessionStorage.getItem('eventimage');
                        this.startTimer2();
                    }
                    else {
                        // On failure
                        this.venues = [];
                        this.cities = [];
                        this.cityExpanded = {};
                        this.dates = [];
                        this.availableShowTimes = {};
                        this.selectedDate = null;
                        this.selectedTime = null;
                    }
                },
                (err) => {
                    this.loadBookingFlag = false;
                    this.venues = [];
                    this.cities = [];
                    this.cityExpanded = {};
                    this.dates = [];
                    this.availableShowTimes = {};
                    this.selectedDate = null;
                    this.selectedTime = null;
                    this.iscancelled = false;
                    if (err.error.code == 303 || err.error.code == 404) {
                        if (err.error.code == 404) {
                            this.iscancelled = true;
                        }
                        const modal = new bootstrap.Modal(document.getElementById('selectSeatCountModalformodelll')!);
                        modal.show();
                    }


                }
            );
    }

    initializeCanvas(): void {
        const container = this.stageContainer.nativeElement;
        const width = container.clientWidth;
        const height = container.clientHeight;
        this.stage = new Konva.Stage({
            container: container,
            width: width,
            height: height,
        });
        this.layer = new Konva.Layer();
        this.stage.add(this.layer);
        // this.transformer = new Konva.Transformer();
        // this.layer.add(this.transformer);
    }
    shouldRenderSeatLayout = false;

    selectedPolygonGroup: Konva.Group | null = null;
    commonseatdata(seatdata: any) {
        //

        if (this.stage) {
            this.stage.destroy();
            this.stage = null as any;
        }

        if (!this.stageContainer?.nativeElement) {
            //console.warn('Stage container not ready. Retrying...');
            return;
        }

        this.initializeCanvas();

        this.zoomLevel = 0.8;
        this.applyZoom();

        const seatJson = structuredClone(seatdata);

        if (seatJson.attrs) {
            seatJson.attrs.scaleX = 1;
            seatJson.attrs.scaleY = 1;
            seatJson.attrs.x = 0;
            seatJson.attrs.y = 0;
        }

        this.convertArcToShape(seatJson);

        this.stage = Konva.Node.create(seatJson, this.stageContainer.nativeElement);

        const containerWidth = this.stageContainer.nativeElement.offsetWidth;
        const containerHeight = this.stageContainer.nativeElement.offsetHeight;
        const stageWidth = this.stage.width();
        const stageHeight = this.stage.height();

        const scaleX = containerWidth / stageWidth;
        const scaleY = containerHeight / stageHeight;
        const scale = Math.min(scaleX, scaleY) * 0.9;

        this.stage.scale({ x: scale, y: scale });
        this.stage.position({
            x: (containerWidth - stageWidth * scale) / 2,
            y: (containerHeight - stageHeight * scale) / 2,
        });

        this.stage.draw();
        this.stage.draggable(true);

        this.stage.find('Image').forEach((node: any) => {
            const imageSrc = node.attrs.src;
            if (!imageSrc) return;

            const imageObj = new Image();
            imageObj.src = imageSrc;

            imageObj.onload = () => {
                node.image(imageObj);
                this.stage.batchDraw();
            };

            imageObj.onerror = () => {
                //console.error('Failed to load image:', imageSrc);
            };
        });

        const sectionMap = new Map<string, any>();

        const processShape = (shape: any, type: string = 'Rect') => {
            const attrs = shape.attrs;
            const sectionKey = attrs.SEAT_TYPE_NAME || attrs.ST || attrs.SN;

            if (!sectionKey) return;

            if (!sectionMap.has(sectionKey)) {
                sectionMap.set(sectionKey, {
                    NAME: sectionKey,
                    PRICE: Number(attrs.SEAT_PRICE || 0),
                    QTY: 0,
                    BOOKED: 0,
                    CAPACITY: attrs.CP || 0,
                    AVAILABLE: attrs.AVAILABLE || 0,
                    MAX_TICKETS: Number(attrs.MAX_TICKETS || 10),
                });
            } else {
                const section = sectionMap.get(sectionKey);
                section.CAPACITY += 1;
                if (attrs.AVAILABLE) section.AVAILABLE += 1;
            }

            shape.on('click', () => {
                const seat = {
                    NAME: attrs.SN,
                    PRICE: Number(attrs.SEAT_PRICE),
                    CP: attrs.CP,
                    AVAILABLE: attrs.AVAILABLE,
                    QTY: attrs.QTY || 0,
                };
                this.selectSeat(seat);
            });
        };

        this.stage.find('Rect').forEach((rect: any) => processShape(rect, 'Rect'));
        this.stage.find('Shape').forEach((shape: any) => {
            if (shape.attrs._convertedFromArc) {
                processShape(shape, 'Arc');
            }
        });

        ['Rect', 'Arc', 'Text', 'Image'].forEach((type) => {
            this.stage.find(type).forEach((node: any) => node.draggable(false));
        });

        // ✅ Polygon Groups — Process and Extract Data Automatically
        this.processPolygonGroups(sectionMap);

        // ✅ Final Store
        this.selectedSeat = Array.from(sectionMap.values());
        //
    }

    posy: any
    posx: any
    private processPolygonGroups(sectionMap: Map<string, any>) {
        const polygonGroups = this.stage.find((node: any) =>
            node instanceof Konva.Group && node.name().startsWith('polygonGroup_')
        ) as Konva.Group[];

        //

        polygonGroups.forEach((group) => {
            group.draggable(false);

            const attrs = group.attrs;
            const sectionKey = attrs.SEAT_TYPE_NAME || attrs.ST || attrs.SN;

            if (!sectionKey) return;

            if (!sectionMap.has(sectionKey)) {
                sectionMap.set(sectionKey, {
                    NAME: sectionKey,
                    PRICE: Number(attrs.SEAT_PRICE || 0),
                    QTY: 0,
                    BOOKED: 0,
                    CAPACITY: Number(attrs.CAPACITY || 0),
                    AVAILABLE: Number(attrs.AVAILABLE || 0),
                    MAX_TICKETS: Number(attrs.MAX_TICKETS || 10),
                });
                //
            }

            group.on('click', () => {
                if (this.selectedPolygonGroup && this.selectedPolygonGroup != group) {
                    this.removePolygonControls(this.selectedPolygonGroup);
                }

                this.posx = group.attrs.x || 0;
                this.posy = group.attrs.y || 0;

                const shape = group.getChildren().find((child) => child instanceof Konva.Shape) as Konva.Shape | undefined;
                if (shape) {
                    this.addPolygonControls(shape, group);
                }

                this.selectedPolygonGroup = group;
            });
        });
    }
    private addPolygonControls(selectedShape: Konva.Shape, selectedGroup: Konva.Group) {
        const selectedShapeParent: any = selectedShape.getParent();

        selectedShapeParent.on('click', (e: any) => {
            //

            const SN = e.target.parent?.attrs.SN;
            const CAPACITY = e.target.parent?.attrs.CAPACITY || 0;
            const AVAILABLE = e.target.parent?.attrs.AVAILABLE || 0;
            const MAX_TICKETS = e.target.parent?.attrs.MAX_TICKETS || 10;
            const SEAT_PRICE = Number(e.target.parent?.attrs.SEAT_PRICE || 0);

            // Store values
            this.SN = SN;
            // this.CAPACITY = CAPACITY;
            // this.AVAILABLE = AVAILABLE;
            // this.MAX_TICKETS = MAX_TICKETS;
            // this.SEAT_PRICE = SEAT_PRICE;

            // this.selectedArc = null;
            // this.selectedRect = null;
            this.selectedPolygonGroup = selectedGroup;

            // ✅ Add polygon seat to selected seats
            const seat = {
                NAME: SN,
                PRICE: SEAT_PRICE,
                CP: CAPACITY,
                AVAILABLE: AVAILABLE,
                MAX_TICKETS: MAX_TICKETS,
                QTY: 0
            };

            this.selectSeat(seat); // ✅ call your existing logic to manage seat selection
        });

        this.layer.draw();
        this.isSpinning = false;
    }
    removePolygonControls(group: Konva.Group) {
        const stage = this.stage;
        const transformers = stage.find('Transformer') as Konva.Transformer[];

        transformers.forEach((transformer) => {
            const nodes = transformer.nodes();
            if (nodes.length && group.getChildren().some(child => nodes.includes(child))) {
                transformer.destroy();
            }
        });

        stage.draw();
    }
    disablePolygonGroup(polygonGroup: Konva.Group): void {
        // Disable group interactivity
        polygonGroup.draggable(false);
        polygonGroup.listening(false);

        // Destroy transformer
        polygonGroup.find('Transformer').forEach((t: any) => t.destroy());

        // Hide and disable joint/curve points
        polygonGroup.find('Circle').forEach((circle: any) => {
            const name = circle.name() || '';
            if (name.startsWith('jointButton_') || name.includes('curveButton_')) {
                circle.draggable(false);
                circle.listening(false);
                circle.hide();
            }
        });

        // Optional: disable all children (text, line, etc.)
        polygonGroup.getChildren().forEach((child) => {
            child.draggable(false);
            child.listening(false);
        });

        this.layer.draw(); // Redraw layer
    }
    convertArcToShape(obj: any): void {
        if (obj.className == 'Arc') {
            const arcAttrs = obj.attrs;
            obj.className = 'Shape';
            obj.attrs._convertedFromArc = true;

            obj.attrs.sceneFunc = function (ctx: any, shape: any) {
                const { innerRadius, outerRadius, angle } = shape.attrs;

                ctx.beginPath();
                ctx.arc(0, 0, outerRadius, 0, (angle * Math.PI) / 180, false);
                ctx.arc(0, 0, innerRadius, (angle * Math.PI) / 180, 0, true);
                ctx.closePath();
                ctx.fillStrokeShape(shape);
            };
        }

        // Recursively convert children
        if (obj.children && Array.isArray(obj.children)) {
            obj.children.forEach((child: any) => this.convertArcToShape(child));
        }
    }

    getDateTimeScheduleDetails(eventId: any, venueid: any) {
        this.loadBookingFlag = true;
        const filter = '';
        var PUBLISH_FOR_GUEST1: any = localStorage.getItem('IS_GUEST');
        var PUBLISH_FOR_GUEST: boolean = false;
        if (PUBLISH_FOR_GUEST1 == true || PUBLISH_FOR_GUEST1 == 'true') {
            PUBLISH_FOR_GUEST = true;
        } else {
            PUBLISH_FOR_GUEST = false;
        }

        //

        this.apiService
            .getDateTimeScheduleDetails(0, 0, '', '', filter, eventId, venueid.id, PUBLISH_FOR_GUEST1)
            .subscribe(
                (data) => {
                    this.loadBookingFlag = false;

                    if (data?.code == 200 && Array.isArray(data.data)) {
                        const scheduleArray = data.data;

                        this.commonShowDataTimeLogic(scheduleArray);
                        // this.activeStep = 2;
                        this.proceed();

                        // ✅ Set venue name from the passed object
                        if (venueid?.name) {
                            this.selectedVenue = { name: venueid.name, CITY_NAME: venueid.city, id: venueid.id, venueShortCode: venueid.venueShortCode, VENUE_STATE_ID: venueid.VENUE_STATE_ID, CITY_ID: venueid.CITY_ID, SCREEN_TYPE: venueid.SCREEN_TYPE };
                        }
                    } else {
                        // On failure
                        this.venues = [];
                        this.availableShowTimes = {};
                        this.selectedDate = null;
                        this.selectedTime = null;
                    }
                },
                (err) => {
                    this.loadBookingFlag = false;
                    this.dates = [];
                    this.availableShowTimes = {};
                    this.selectedDate = null;
                    this.selectedTime = null;
                }
            );
    }

    commonShowDataTimeLogic(data: any) {
        //

        const scheduleArray = data;
        this.dates = [];
        this.availableShowTimes = {};

        scheduleArray.forEach((schedule: any) => {
            const [year, month, day] = schedule.SHOW_DATE.split('-');
            const date = new Date(+year, +month - 1, +day); // 🔒 SAFE

            const displayOptions: Intl.DateTimeFormatOptions = {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
            };

            const displayDateString = new Intl.DateTimeFormat(
                'en-US',
                displayOptions
            ).format(date);

            this.dates.push({
                display: displayDateString,
                fullDate: date,
            });

            const dateKey = this.formatDateToKey(date);

            // this.availableShowTimes[dateKey] = schedule.TIMES;
            this.availableShowTimes[dateKey] = schedule.TIMES.map((time: any) => {
                // console.log(time);
                return {
                    ...time,
                    isDisabled: time.AVAILABLE_FOR_BOOKING == 0 && time.LOAD_FROM_TUGOZ != true,
                    PERCENT_SOLD: (Number(time.TOTAL_SEATS || 0) > 0 && time.LOAD_FROM_TUGOZ != true
                        ? ((Number(time.BOOKED_SEATS || 0) / (Number(time.BOOKED_SEATS || 0) + Number(time.AVAILABLE_FOR_BOOKING || 0))) * 100).toFixed(2)
                        : "0.00"),
                };
            });
            // console.log(this.availableShowTimes);
            // PERCENT_SOLD: (Number(time.AVAILABLE_FOR_BOOKING || 0) > 0
            // ? ((Number(time.BOOKED_SEATS || 0) / Number(time.AVAILABLE_FOR_BOOKING || 0)) * 100).toFixed(2)
            // : "0.00"),
            //isDisabled: time.AVAILABLE_FOR_BOOKING == 0,
        });

        if (this.dates.length > 0) {
            this.selectDate(this.dates[0].fullDate);

            // Auto-select the only time if IS_MULTIPLE_TIME is false

            //

            if (!this.isMultipleTime) {
                const dateKey = this.formatDateToKey(this.dates[0].fullDate);
                const times: any = this.availableShowTimes[dateKey];
                if (times && times.length > 0) {
                    // this.selectedTime = times[0].SHOW_TIME;
                    this.eventscheduleid = times[0];
                }
            }
        }
    }

    showPreviousButton(): boolean {
        if (this.activeStep == 1 && this.isMultipleVenues) {
            return false;
        }

        if (this.activeStep == 2 && !this.isMultipleVenues) {
            return false;
        }


        if (
            this.activeStep == 3 &&
            !this.isMultipleVenues &&
            !this.isMultipleDates &&
            !this.isMultipleTime
        ) {
            return false;
        }

        // Default: show if step > 1
        return this.activeStep > 1;
    }

    // selectDate(date: Date) {
    // this.selectedDate = date;
    // const dateKey = this.formatDateToKey(date);
    // this.times = this.availableShowTimes[dateKey] || [];
    // if (!this.isMultipleTime && this.times.length > 0) {
    // this.selectedTime = this.times[0]?.SHOW_TIME || this.times[0];
    // } else {
    // this.selectedTime = null;
    // }
    // }
    selectDate(date: Date) {
        this.selectedDate = date;
        // console.log('2', this.selectedDate)
        const dateKey = this.formatDateToKey(date);
        this.times = this.availableShowTimes[dateKey] || [];

        if (!this.isMultipleTime && this.times.length > 0) {
            const firstAvailable = this.times.find(t => !t.isDisabled);
            if (firstAvailable) {
                // this.selectedTime = firstAvailable.SHOW_TIME;
                this.eventscheduleid = firstAvailable;
                this.EVENT_SCHEDULE_ID = firstAvailable.EVENT_SCHEDULE_ID;
                this.selectTime(firstAvailable)
            } else {
                this.selectedTime = null;
                this.eventscheduleid = null;
            }
        } else {
            this.selectedTime = null;
            this.eventscheduleid = null;
        }
    }

    eventscheduleid: any;
    storetime: any;
    parseCustomDate(dateStr: string): Date {
        const [datePart, hour, min, ampm] = dateStr.split(/[\s:]+/); // e.g., ['2025-07-07', '12', '04', 'PM']
        const [year, month, day] = datePart.split('-').map(Number);
        var hours = Number(hour);
        const minute = Number(min);
        // Convert 12-hour to 24-hour
        if (ampm == 'PM' && hours != 12) hours += 12;
        if (ampm == 'AM' && hours == 12) hours = 0;

        return new Date(year, month - 1, day, hours, minute);
    }
    selectTime(time: any) {
        this.storetime = null;
        this.selectedTime = null;
        this.storetime = time;
        const isEarlyAccess = time?.IS_EARLY_ACCESS_REQUIRED;
        const now = new Date();

        var earlyAccessDate: any = null
        if (time?.EARLY_ACCESS_DATE != null)
            earlyAccessDate = this.parseCustomDate(time?.EARLY_ACCESS_DATE);
        const bookingStart = this.parseCustomDate(time?.BOOKING_DATE_START);
        const bookingEnd = this.parseCustomDate(time?.BOOKING_DATE_END);

        // If early access is required
        var IS_MEMBER = localStorage.getItem('IS_MEMBER');

        // if (IS_MEMBER == 'M' && isEarlyAccess == true && now < earlyAccessDate) {
        // this.toastr.info("Booking is not started for this show.");
        // return;
        // }
        // else if (now < bookingStart) {
        // this.toastr.info("Booking is not started for this show.");
        // return;
        // } else if (now > bookingEnd) {
        // this.toastr.info("Booking is closed now for this show.");
        // return;
        // }
        if (now > bookingEnd) {
            this.toastr.info("Booking is closed now for this show.");
            return;
        }
        if (isEarlyAccess && IS_MEMBER == 'M') {
            if (now < earlyAccessDate) {
                this.toastr.info("Booking is not started for this show.");
                return;
            }
        } else {

            if (now < bookingStart) {
                this.toastr.info("Booking is not started for this show.");
                return;
            }
        }
        this.selectedTime = time?.SHOW_TIME;
        this.EVENT_SCHEDULE_ID = time?.EVENT_SCHEDULE_ID
        this.eventscheduleid = time;
        if (time.LOAD_FROM_TUGOZ == true) {
            this.tugozid = time.TUGOZ_LAYOUT_ID == null ? 0 : Number(time.TUGOZ_LAYOUT_ID);
            this.istugoz = true;
        } else {
            this.istugoz = false;
        }
        // console.log(this.istugoz)
    }

    // selectTime1(time: any) {
    // //
    // this.storetime = null;
    // this.storetime = time;
    // const isEarlyAccess = time?.IS_EARLY_ACCESS_REQUIRED;
    // const now = new Date();

    // // Parse dates from input
    // // const earlyAccessDate = new Date(time?.EARLY_ACCESS_DATE);
    // // const bookingStart = new Date(time?.BOOKING_DATE_START);
    // // const bookingEnd = new Date(time?.BOOKING_DATE_END);
    // var earlyAccessDate: any = null
    // if (time?.EARLY_ACCESS_DATE != null)
    // earlyAccessDate = this.parseCustomDate(time?.EARLY_ACCESS_DATE);

    // const bookingStart = this.parseCustomDate(time?.BOOKING_DATE_START);
    // const bookingEnd = this.parseCustomDate(time?.BOOKING_DATE_END);

    // // If early access is required
    // if (isEarlyAccess) {
    // if (now < earlyAccessDate) {
    //
    // this.toastr.info("Booking is not started for this time.");
    // this.loadBookingFlag = false;

    // return;
    // }
    // } else {
    // // For regular booking window
    // if (now < bookingStart) {
    //
    // this.toastr.info("Booking is not started for this time.");
    // this.loadBookingFlag = false;

    // return;
    // } else if (now > bookingEnd) {
    //
    // this.toastr.info("Booking is closed now for this time.");
    // this.loadBookingFlag = false;

    // return;
    // }
    // }

    // // Check if show time is in the future
    // const showTime = time?.SHOW_TIME?.slice(0, 5); // Assuming format is "HH:mm"
    // const [hours, minutes] = showTime.split(':').map(Number);
    // const showDateTime = new Date();
    // showDateTime.setHours(hours, minutes, 0, 0);

    // if (showDateTime > now) {
    // this.toastr.info("Booking not started yet for this time.");
    // this.loadBookingFlag = false;

    // } else {
    // //
    // this.selectedTime = time?.SHOW_TIME;
    // this.EVENT_SCHEDULE_ID = time?.EVENT_SCHEDULE_ID
    // this.eventscheduleid = time;
    // this.getDataForBooking(this.eventscheduleid);

    // //
    // }
    // }


    loadBookingFlag2 = false;
    selectTime1(time: any) {
        this.storetime = null;
        this.storetime = time;
        const isEarlyAccess = time?.IS_EARLY_ACCESS_REQUIRED;
        const now = new Date();

        var earlyAccessDate: any = null
        if (time?.EARLY_ACCESS_DATE != null)
            earlyAccessDate = this.parseCustomDate(time?.EARLY_ACCESS_DATE);
        const bookingStart = this.parseCustomDate(time?.BOOKING_DATE_START);
        const bookingEnd = this.parseCustomDate(time?.BOOKING_DATE_END);

        // If early access is required
        var IS_MEMBER = localStorage.getItem('IS_MEMBER');
        // if (IS_MEMBER == 'M' && isEarlyAccess == true && now < earlyAccessDate) {
        // this.toastr.info("Booking is not started for this show.");
        // this.loadBookingFlag = false;
        // return;
        // }
        // else if (now < bookingStart) {
        // this.toastr.info("Booking is not started for this show.");
        // this.loadBookingFlag = false;
        // return;
        // } else if (now > bookingEnd) {
        // this.toastr.info("Booking is closed now for this show.");
        // this.loadBookingFlag = false;
        // return;
        // }
        this.IS_QUEUE_ENABLED = time.IS_QUEUE_ENABLED
        if (now > bookingEnd) {
            this.toastr.info("Booking is closed now for this show.");
            return;
        }
        if (isEarlyAccess && IS_MEMBER == 'M') {
            if (now < earlyAccessDate) {
                this.toastr.info("Booking is not started for this show.");
                return;
            }
        } else {

            if (now < bookingStart) {
                this.toastr.info("Booking is not started for this show.");
                return;
            }
        }
        this.selectedTime = time?.SHOW_TIME;
        this.EVENT_SCHEDULE_ID = time?.EVENT_SCHEDULE_ID
        this.eventscheduleid = time;
        // console.log(this.istugoz);
        // console.log('captchaRef2', this.captchaRef3);
        // if (this.captchaRef3) {
        //     this.captchaRef3.resetCaptcha();
        //     this.captchaToken2 = null;
        // }
        const modalEl = document.getElementById('eventinfo');
        if (modalEl) {
            // Move focus away before aria-hidden is set on close to avoid accessibility warning
            modalEl.addEventListener('hide.bs.modal', () => {
                (document.activeElement as HTMLElement)?.blur();
            }, { once: true });
            const modal = new bootstrap.Modal(modalEl);
            modal.show();
        }

        // if (this.istugoz == false)
        // this.getDataForBooking(this.eventscheduleid);
        // else {
        // this.loadBookingFlag = false;
        // this.loadBookingFlag2 = true;
        // console.log(sessionStorage.getItem('preload'), '=', this.tugozid);
        // if (sessionStorage.getItem('preload') != this.tugozid)
        // this.tugozInstance.embed(this.tugozid);
        // console.log('here', this.tugozInstance);
        // this.activeStep = 3;


        // setTimeout(() => {

        // // const div = document.getElementById('c');
        // // if (div) {
        // if (this.istugoz) {
        // // this.loadTugozScript();
        // this.openTugoz();
        // } else {
        // this.closeTugoz();
        // }
        // // startTugoz(this.tugozid);
        // // } else {

        // // }
        // }, 100);
        // // setTimeout(() => {
        // // this.loadBookingFlag2 = false;
        // // }, 3000)
        // }
    }
    cancelproceed() {
        this.loadBookingFlag = false;
        this.loadBookingFlag2 = false;
        // console.log('captchaRef2', this.captchaRef3);
        // if (this.captchaRef3) {
        //     this.captchaRef3.resetCaptcha();
        //     this.captchaToken2 = null;
        // }
        // this.captchaToken2 = null
    }
    proceedToSeatSelection() {
        // if (this.IS_QUEUE_ENABLED == true && this.captchaToken2 == null) {
        //     this.toastr.error(
        //         'Please complete the CAPTCHA before proceed.',
        //         'Error'
        //     );
        //     this.loadBookingFlag = false;
        //     this.loadBookingFlag2 = false;
        //     return;
        // } else
        {
            if (this.istugoz == false)
                this.getDataForBooking(this.eventscheduleid);
            else {
                this.loadBookingFlag = false;
                this.loadBookingFlag2 = true;
                // console.log(sessionStorage.getItem('preload'), '=', this.tugozid);
                // if (sessionStorage.getItem('preload') != this.tugozid)
                this.tugozInstance.embed(this.tugozid);
                // console.log('here', this.tugozInstance);
                this.activeStep = 3;


                setTimeout(() => {

                    // const div = document.getElementById('c');
                    // if (div) {
                    if (this.istugoz) {
                        // this.loadTugozScript();
                        this.openTugoz();
                    } else {
                        this.closeTugoz();
                    }
                    // startTugoz(this.tugozid);
                    // } else {

                    // }
                }, 100);
                // setTimeout(() => {
                // this.loadBookingFlag2 = false;
                // }, 3000)
            }
        }
    }



    isBookingLoading: boolean = false; // Loading flag for booking data

    tickets: any[] = [];


    bookingMeta: any;

    // Tushar code

    tickets1: any[] = [];
    stage!: Konva.Stage;
    layer!: Konva.Layer;
    scaleBy = 1.05;

    selectedSeat: any[] = [];

    getTotalTickets1(): number {
        return this.selectedSeat.reduce((sum, t) => sum + t.QTY, 0);
    }

    getTotalAmount1(): number {
        return this.selectedSeat.reduce((sum, t) => sum + t.QTY * t.PRICE, 0);
    }

    selectSeat(seat: any) {
        const exists = this.selectedSeat.find((s: any) => s.NAME == seat.NAME);
        if (!exists) {
            this.selectedSeat.push(seat);
        }
    }

    returnData(): any {

        // this.getTotalTickets() != 0);

        if (this.activeStep == 2 && !this.selectedTime) {
            return true;
        } else if (
            this.activeStep == 3 &&
            this.getTotalTickets1() == 0 &&
            this.Hoisting_Type == 'S'
        ) {
            return true;
        } else if (
            this.activeStep == 3 &&
            this.getTotalTickets() == 0 &&
            this.Hoisting_Type == 'U'
        ) {
            return true;
        } else if (
            this.activeStep == 3 &&
            this.selectedSeats1.length != this.selectedSeatCount &&
            this.Hoisting_Type == 'C'
        ) {
            return true;
        } else {
            return false;
        }
    }

    // onWheel(event: WheelEvent) {
    //     event.preventDefault();
    //     const oldScale = this.stage.scaleX();
    //     const pointer = this.stage.getPointerPosition();
    //     const scale =
    //         event.deltaY > 0 ? oldScale / this.scaleBy : oldScale * this.scaleBy;

    //     const mousePointTo = {
    //         x: (pointer!.x - this.stage.x()) / oldScale,
    //         y: (pointer!.y - this.stage.y()) / oldScale,
    //     };

    //     this.stage.scale({ x: scale, y: scale });

    //     const newPos = {
    //         x: pointer!.x - mousePointTo.x * scale,
    //         y: pointer!.y - mousePointTo.y * scale,
    //     };

    //     this.stage.position(newPos);
    //     this.stage.batchDraw();
    // }

    addTicket1(ticket: any, i: number) {
        //

        // if (this.selectedSeat) {
        // this.selectedSeat[i].QTY = (this.selectedSeat[i].QTY || 0) + 1;
        // }
        ////

        const maxTickets = ticket.MAX_TICKETS;
        const currentQty = ticket.QTY;
        const totalAvailable = ticket.AVAILABLE;

        if (totalAvailable <= 0) {
            this.toastr.warning('No seats available for this section.');
            return;
        }

        if (currentQty >= totalAvailable) {
            this.toastr.warning(`Only ${totalAvailable} seats are available for ${ticket.NAME}.`);
            return;
        }

        if (currentQty >= maxTickets) {
            this.toastr.warning(`You can select a maximum of ${maxTickets} tickets in ${ticket.NAME}.`);
            return;
        }

        // ✅ All good – add ticket
        ticket.QTY++;
        ticket.BOOKED++;
    }

    removeTicket1(i: number) {
        if (this.selectedSeat[i] && this.selectedSeat[i].QTY > 0) {
            this.selectedSeat[i].QTY -= 1;
            this.selectedSeat[i].BOOKED -= 1;
        }
    }

    ngAfterViewChecked() {
        if (this.shouldRenderSeatLayout && this.stageContainer?.nativeElement) {
            this.shouldRenderSeatLayout = false; // avoid re-triggering
            requestAnimationFrame(() => {
                this.commonseatdata(this.seatJsonData);
            });
        }
    }
    sectionList: any;
    finalSectionList: any;
    SCREEN_TYPE: any;
    maxWidth: any;
    maxHeight: any;
    N_EVENT_SCHEDULE_ID: any;
    N_EVENT_ID: any;
    IS_QUEUE_ENABLED = false
    max_limit = 10;
    getDataForBooking(data: any) {
        // const filter = {
        // $and: [{ EVENT_DETAILS_ID: data.EVENT_SCHEDULE_ID }],
        // };
        const filter = " AND EVENT_DETAILS_ID='" + data.EVENT_SCHEDULE_ID + "' AND HOSTING_TYPE='" + this.Hoisting_Type + "'";
        this.QUEUE_ID = sessionStorage.getItem('queuenumber') && sessionStorage.getItem('queuenumber') !== '' ? sessionStorage.getItem('queuenumber') : '';
        //);
        this.IS_QUEUE_ENABLED = false;
        this.apiService.getDataForBooking(0, 0, 'ID', 'desc', filter, data.EVENT_SCHEDULE_ID,
            this.eventID,
            localStorage.getItem('deviceId'), this.Hoisting_Type, this.SESSION_ID, this.QUEUE_ID && this.QUEUE_ID !== '' ? this.QUEUE_ID : null).subscribe(
                (res: any) => {
                    this.is_event_heavy = false;
                    clearInterval(this.interval2);
                    if (res?.code == 200 && res?.data?.length) {
                        this.bookingMeta = res.data[0]; // Save original booking metadata
                        this.IS_QUEUE_ENABLED = res.data[0].IS_QUEUE_ENABLED;

                        // if (res.data[0].SESSION_KEY !=undefined && res.data[0].SESSION_KEY != null) {
                        //     this.SESSION_ID = res.data[0].SESSION_KEY;
                        //     sessionStorage.setItem('sessionid', this.SESSION_ID);
                        // }

                        if (this.IS_QUEUE_ENABLED) {
                            this.QUEUE_ID = res.data[0].RECORD_ID ?? '';
                            sessionStorage.setItem('queuenumber', this.QUEUE_ID ? this.QUEUE_ID.toString() : '');
                        }



                        this.BOOKING_DATE_START = this.bookingMeta?.BOOKING_DATE_START;
                        this.BOOKING_DATE_END = this.bookingMeta?.BOOKING_DATE_END;
                        this.CHECK_DATE_START = this.bookingMeta?.CHECK_DATE_START;
                        this.EARLY_ACCESS_DATE = this.bookingMeta?.EARLY_ACCESS_DATE;
                        this.USER_RESERVED_TICKET_COUNT = this.bookingMeta?.USER_RESERVED_TICKET_COUNT || 0;
                        this.selectedVenue['RESERVATION_MODE'] = this.bookingMeta?.RESERVATION_MODE;
                        this.selectedVenue['VENUE_RESERVED_SEATS'] = Number(this.bookingMeta?.VENUE_RESERVED_SEATS) || 0;
                        if (this.Hoisting_Type == 'U') {
                            if (this.bookingMeta?.AVAILABLE_FOR_BOOKING == 0) {
                                const modal = new bootstrap.Modal(document.getElementById('selectSeatCountModalformodelll')!);
                                modal.show();
                            }
                            const filteredSeats = JSON.parse(
                                this.bookingMeta?.SEAT_LAYOUT_JSON || '[]'
                            );
                            const seatData = filteredSeats.filter((item: any) =>
                                (item.IS_DELETE == 1 || item.IS_DELETE == true) ||
                                    (item.IS_WEB_HIDE == 1 || item.IS_WEB_HIDE == true)
                                    ? false
                                    : true
                            );
                            // seatData.sort((a: any, b: any) => Number(a.SEAT_PRICE) - Number(b.SEAT_PRICE));
                            this.activeStep = 3;
                            this.loadBookingFlag = true;

                            seatData.sort((a: any, b: any) => Number(a.SEAT_PRICE) - Number(b.SEAT_PRICE));

                            this.tickets = seatData.map((seat: any) => ({
                                id: seat._id,
                                NAME: seat.SEAT_TYPE_NAME,
                                PRICE: Number(seat.SEAT_PRICE),
                                QTY: 0,
                                CAPACITY: Number(seat.CAPACITY || 0),
                                BOOKED: 0,
                                AVAILABLE: Number(seat.AVAILABLE_SEATS || 0) - Number(seat.TOTAL_BOOKED || 0),
                                PLAN_SEATS: Number(seat.PLAN_SEATS || 0) - Number(seat.PLAN_BOOKED || 0),
                                REGULAR_SEATS: Number(seat.REGULAR_SEATS || 0) - Number(seat.REGULAR_BOOKED || 0),
                                MAX_TICKETS: Number(seat.MAX_TICKETS || 0),
                                BOOKING_FEE: Number(seat.BOOKING_FEE || 0),
                                BOOKING_FEE_TYPE: seat.BOOKING_FEE_TYPE,
                                TOTAL_BOOKED: Number(seat.TOTAL_BOOKED || 0),
                                REGULAR_BOOKED: Number(seat.REGULAR_BOOKED || 0),
                                PLAN_BOOKED: Number(seat.PLAN_BOOKED || 0),
                                PERCENT_SOLD: (Number(seat.AVAILABLE_SEATS || 0) > 0
                                    ? ((Number(seat.TOTAL_BOOKED || 0) / Number(seat.AVAILABLE_SEATS || 0)) * 100).toFixed(2)
                                    : "0.00"),
                                AVAILABLE_SEATS: Number(seat.AVAILABLE_SEATS || 0),
                                PLAN_SEATSss: Number(seat.PLAN_SEATS || 0) - Number(seat.PLAN_BOOKED || 0),
                                REGULAR_SEATSss: Number(seat.REGULAR_SEATS || 0) - Number(seat.REGULAR_BOOKED || 0),

                                reveredselectedseat: 0
                            }));

                            this.loadBookingFlag = false;
                            this.dummytickets = JSON.parse(JSON.stringify(this.tickets));
                        } else if (this.Hoisting_Type == 'S') {
                            if (this.bookingMeta?.AVAILABLE_FOR_BOOKING == 0) {
                                const modal = new bootstrap.Modal(document.getElementById('selectSeatCountModalformodelll')!);
                                modal.show();
                            }

                            this.seatJsonData = JSON.parse(this.bookingMeta?.SEAT_LAYOUT_JSON || '[]');
                            // //
                            this.loadBookingFlag = false;
                            this.shouldRenderSeatLayout = true;
                            this.activeStep = 3;

                            this.loadBookingFlag = false;
                        }
                        else if (this.Hoisting_Type == 'C') {
                            this.max_limit = this.bookingMeta?.MAX_LIMIT != undefined && this.bookingMeta?.MAX_LIMIT != null && this.bookingMeta?.MAX_LIMIT != '' ? Number(this.bookingMeta?.MAX_LIMIT) : 10;
                            if (this.bookingMeta?.AVAILABLE_FOR_BOOKING == 0) {
                                const modal = new bootstrap.Modal(
                                    document.getElementById('selectSeatCountModalformodelll')!
                                );
                                modal.show();
                            } else {
                                // this.CHARTED_AVAILABLE_FOR_BOOKING = this.bookingMeta?.AVAILABLE_FOR_BOOKING;
                                this.CHARTED_AVAILABLE_FOR_BOOKING = this.bookingMeta?.AVAILABLE_FOR_BOOKING < this.max_limit ? this.bookingMeta?.AVAILABLE_FOR_BOOKING : this.max_limit;
                                const modal = new bootstrap.Modal(
                                    document.getElementById('selectSeatCountModal')!
                                );

                                if (!this.selectedSeatModalOpened) {
                                    const modal = new bootstrap.Modal(
                                        document.getElementById('selectSeatCountModal')!
                                    );
                                    modal.show();
                                    this.selectedSeatModalOpened = true;
                                }


                                this.activeStep = 3;
                                this.loadBookingFlag = false;

                                // this.SCREEN_MASTER.LAYOUT_JSON = JSON.parse(
                                // this.bookingMeta?.SEAT_LAYOUT_JSON || '[]'
                                // );
                                // const rawRows = this.bookingMeta?.SEAT_LAYOUT_JSON
                                // ? JSON.parse(this.bookingMeta?.SEAT_LAYOUT_JSON)
                                // : [];

                                const rawRows = this.bookingMeta?.SEAT_LAYOUT_JSON || [];

                                this.SCREEN_MASTER.LAYOUT_JSON =
                                    this.convertWebsiteJsonToAdminFormat(rawRows);

                                if (
                                    this.SCREEN_MASTER.LAYOUT_JSON[0]?.SW == undefined ||
                                    this.SCREEN_MASTER.LAYOUT_JSON[0]?.SW == null
                                ) {
                                    this.SCREEN_MASTER.LAYOUT_JSON[0].SW = 200;
                                }

                                if (
                                    this.SCREEN_MASTER.LAYOUT_JSON[0]?.SL == undefined ||
                                    this.SCREEN_MASTER.LAYOUT_JSON[0]?.SL == null
                                ) {
                                    this.SCREEN_MASTER.LAYOUT_JSON[0].SL = this.maxWidth / 2 - 100;
                                }

                                this.dummylayoutforcharted = [...this.SCREEN_MASTER.LAYOUT_JSON];

                                // Handle RTL
                                // this.SCREEN_MASTER.LAYOUT_JSON.forEach((section: any) => {
                                // if (section.CS == 'RTL') {
                                // section.R.forEach((row: any) => {
                                // row.ST = [...row.ST].reverse();
                                // });
                                // }
                                // });

                                // Section list & max width calc
                                // let maxWidth = 0;
                                // this.sectionList = [];

                                // this.SCREEN_MASTER.LAYOUT_JSON.forEach((section: any) => {
                                // section.isEditable = false;

                                // const firstRow = section.R?.[0];
                                // if (firstRow?.ST) {
                                // const currentWidth =
                                // ((section['R'][0]['ST'].length + 1) * 24);
                                // if (currentWidth > maxWidth) {
                                // maxWidth = currentWidth;
                                // }
                                // }

                                // this.sectionList.push({
                                // name: section.SN,
                                // price: Number(section.SP),
                                // totalSeats: section.R?.reduce((sum: number, row: any) => {
                                // const validSeats =
                                // row.ST?.filter(
                                // (seat: any) => seat.IB == 'B' && seat.SNA == 0
                                // ) || [];
                                // return sum + validSeats.length;
                                // }, 0),
                                // });
                                // });


                                // this.maxWidth = maxWidth;
                                this.getSectionData();
                                // setTimeout(() => {
                                // const wrapperEl = document.getElementById('zoom-wrapper');
                                // const contentEl = document.getElementById('zoom-content');

                                // if (wrapperEl && contentEl) {
                                // const wrapperWidth = wrapperEl.offsetWidth;
                                // const contentWidth = contentEl.scrollWidth;
                                // this.zoomLevel =
                                // wrapperWidth > contentWidth ? 1 : wrapperWidth / contentWidth;
                                // this.translateY = 0;
                                // }
                                // }, 2000);

                            }
                            // else {

                            // this.activeStep = 3;
                            // this.loadBookingFlag = false;
                            // setTimeout(() => {
                            // const div = document.getElementById('c102416');
                            // if (div) {
                            //
                            // // Safe to initialize Tugoz widget here
                            // } else {
                            //
                            // }
                            // startTugoz('Angular Developer');
                            // }, 2000);

                            // }
                        }
                        if (this.IS_QUEUE_ENABLED == true) {
                            this.startTimer3();
                        }
                        this.updateStepTitle();
                    }
                    else if (res?.code == 202 || res?.code == 300) {

                        // console.log('called .');

                        this.is_event_heavy = true;
                        this.loadBookingFlag = false;
                        this.position = Number(res.position)
                        this.QUEUE_ID = res.RECORD_ID ?? '';
                        sessionStorage.setItem('queuenumber', this.QUEUE_ID ? this.QUEUE_ID.toString() : '');
                        this.SESSION_ID = res.SESSION_KEY;
                        // console.log('res=>', res);
                        sessionStorage.setItem('sessionid', this.SESSION_ID);
                        this.BOOKING_PERCENTAGE = res.BOOKING_PERCENTAGE;
                        // this.LAST_WAITING_POSITION = res.LAST_WAITING_POSITION;
                        this.startTimer2();
                    } else {
                        this.tickets = [];
                    }


                },
                (error) => {
                    // //console.error('Booking API Error:', error);
                    this.tickets = [];
                    this.loadBookingFlag = false;
                    this.iscancelled = false;
                    if (error.error.code == 303 || error.error.code == 404) {
                        if (error.error.code == 404) {
                            this.iscancelled = true;
                        }
                        const modal = new bootstrap.Modal(document.getElementById('selectSeatCountModalformodelll')!);
                        modal.show();
                    }
                }
            );
    }
    iscancelled = false;

    formatDateToKey(date: Date): string {
        if (!(date instanceof Date) || isNaN(date.getTime())) {
            return 'Invalid date';
        }
        // console.log(date);

        // 🔒 Normalize time to prevent date rollback
        const localDate = new Date(date);
        localDate.setHours(12, 0, 0, 0);

        const year = localDate.getFullYear();
        const month = String(localDate.getMonth() + 1).padStart(2, '0');
        const day = String(localDate.getDate()).padStart(2, '0');
        // console.log(day);

        return `${year}-${month}-${day}`;
    }

    // formatDateToKey(date: Date): string {
    //     const year = date.getFullYear();
    //     const month = (date.getMonth() + 1).toString().padStart(2, '0');
    //     const day = date.getDate().toString().padStart(2, '0');
    //     console.log(day);

    //     return `${year}-${month}-${day}`;
    // }

    toggleCity(city: string) {
        this.cityExpanded[city] = !this.cityExpanded[city];
    }

    Hoisting_Type: any;
    // selectVenue(venue: any) {
    // this.Hoisting_Type = venue.HOSTING_TYPE;
    // this.selectedVenue = venue;

    // //
    // this.SCREEN_TYPE = this.selectedVenue.SCREEN_TYPE
    // this.getDateTimeScheduleDetails(this.eventID, this.selectedVenue);
    // }

    selectVenue(venue: any) {
        this.Hoisting_Type = venue.HOSTING_TYPE;
        this.selectedVenue = venue;


        if (this.selectedVenue.LOAD_FROM_TUGOZ == true) {
            this.tugozid = this.selectedVenue.TUGOZ_LAYOUT_ID == null ? 0 : Number(this.selectedVenue.TUGOZ_LAYOUT_ID);
            this.istugoz = true;
        } else {
            this.tugozid = 0;
            this.istugoz = false;
        }

        this.SCREEN_TYPE = this.selectedVenue.SCREEN_TYPE
        this.getDateTimeScheduleDetails(this.eventID, this.selectedVenue);
    }

    filteredVenuesByCity(city: string): any[] {
        // Explicitly define return type as array
        // //

        const filtered = this.venues.filter((venue: any) => venue.city == city);
        return filtered || []; // **Ensures an empty array is returned if filter results in null/undefined (though filter usually returns [] already)**
    }


    ticketQuantity: number = 0;
    ticketQuantityy: number = 0;
    selectedCityId: any;


    hover: any;

    addTicket(ticket: any, i: number): void {
        const maxTickets = ticket.MAX_TICKETS;
        const currentQty = ticket.QTY;
        var totalAvailable = 0;


        if (!this.memberId || !this.selectedmembership?.ID || this.selectedVenue.RESERVATION_MODE == 'V') {
            totalAvailable = ticket.REGULAR_SEATS;
        } else {
            totalAvailable = ticket.AVAILABLE;
        }
        // console.log(totalAvailable);
        if (this.selectedmembership?.ID && this.getTotalTickets() >= 2) {
            this.toastr.warning('You can choose up to 2 tickets with your membership.');
            return;
        }

        if (totalAvailable <= 0) {
            this.toastr.warning('No seats available for this section.');
            return;
        }

        if (currentQty >= totalAvailable) {
            this.toastr.warning(`Only ${totalAvailable} seats are available for ${ticket.NAME}.`);
            return;
        }

        if (currentQty >= maxTickets) {
            this.toastr.warning(`You can select a maximum of ${maxTickets} tickets in ${ticket.NAME}.`);
            return;
        }


        if (this.selectedmembership?.ID && this.selectedVenue.RESERVATION_MODE != 'V') {

            // var remainingseats = this.planselecteduseddata.NO_OF_RESERVED_SEATS - this.planselecteduseddata.USED_QUOTA;
            let remainingseats = this.ALREADY_USED_COUNT == 0 ?
                this.planselecteduseddata.NO_OF_RESERVED_SEATS -
                this.planselecteduseddata.USED_QUOTA :
                this.ALREADY_USED_COUNT == 1 && (this.planselecteduseddata.NO_OF_RESERVED_SEATS -
                    this.planselecteduseddata.USED_QUOTA >= 1) ? 1 : this.ALREADY_USED_COUNT == 2 ? 0 : 0;




            var remainingseats1 = 0;

            if (remainingseats >= 2) {
                remainingseats1 = 2
            } else {
                remainingseats1 = remainingseats
            }

            if (remainingseats1 > 0) {
                var totalplanseats = this.tickets.reduce((sum, t) => sum + t.reveredselectedseat, 0);
                // console.log(ticket.PLAN_SEATSss);
                //  console.log(ticket.REGULAR_SEATS);
                if (ticket.REGULAR_SEATS == 0 && ticket.PLAN_SEATSss > 0) {

                    if (totalplanseats >= remainingseats1) {
                        this.toastr.warning(`You can select only ${remainingseats1} reserved tickets.`);
                        return;
                    }
                    else {
                        ticket.reveredselectedseat++
                        ticket.PLAN_SEATSss--
                    }

                } else {
                    // console.log(totalplanseats, remainingseats1, ticket.PLAN_SEATSss);

                    if (totalplanseats >= remainingseats1 || ticket.PLAN_SEATSss == 0) {
                        if (currentQty - ticket.reveredselectedseat >= ticket.REGULAR_SEATS && ticket.PLAN_SEATSss > 0) {
                            this.toastr.warning(`Only ${ticket.REGULAR_SEATS} General seats are available for ${ticket.NAME}.`);
                            return;
                        } else {

                        }
                    } else {
                        ticket.reveredselectedseat++
                        ticket.PLAN_SEATSss--
                    }
                }
            } else {

                if (this.USED_COUNT != undefined && this.USED_COUNT <= 0 && ticket.REGULAR_SEATS == 0) {
                    this.toastr.warning(
                        'Your membership quota has been fully used.Please select regular seats.'
                    );
                    return;
                }
                if (remainingseats <= 0 && ticket.REGULAR_SEATS == 0) {
                    this.toastr.warning(
                        'Your membership’s reserved seat quota for this event has been completely used.Please select regular seats.'
                    );
                    return;
                }
                // if (remainingseats == 0) {
                //     // this.toastr.warning('Your membership’s reserved seat quota for this event has been completely used.Please select regular seats.');
                //     if (currentQty >= ticket.REGULAR_SEATS) {
                //         this.toastr.warning(`Your membership’s reserved seat quota for this event has been completely used.Please General seats for ${ticket.NAME}.`);
                //         return;
                //     } else {
                //         this.toastr.warning('Your membership’s reserved seat quota for this event has been completely used.Please select regular seats. ' + `Also General seats are not available for ${ticket.NAME}.`);
                //     }
                //     return;

                // } else
                if (currentQty >= ticket.REGULAR_SEATS) {

                    this.toastr.warning(`Only ${ticket.REGULAR_SEATS} General seats are available for ${ticket.NAME}.`);
                    return;
                } else {

                }
            }

        }
        ticket.QTY++;
        ticket.BOOKED++;
    }

    removeTicket(ticket: any, i: number): void {
        if (ticket.QTY > 0) {
            ticket.QTY--;
            ticket.BOOKED--;
            if (ticket.reveredselectedseat > 0) {
                ticket.reveredselectedseat--
                ticket.PLAN_SEATSss++
            }


        }
    }

    getTotalTickets(): number {
        return this.tickets.reduce((sum, t) => sum + t.QTY, 0);
    }

    getTotalAmount(): any {
        // //

        if (this.Hoisting_Type == 'U') {
            return this.tickets.reduce((sum, t) => sum + t.QTY * t.PRICE, 0);
        } else if (this.Hoisting_Type == 'S') {
            return this.selectedSeat.reduce((sum, t) => sum + t.QTY * t.PRICE, 0);
        } else if (this.Hoisting_Type == 'C') {
            return this.selectedSeats1.reduce((sum, seat) => sum + Number(seat.SP), 0);

        } else {
            return 0;
        }
    }

    //------------------------------------- step 3 ------------------------------------- //

    //------------------------------------- step 4 ------------------------------------- //

    activeTab: 'orderSummary' | 'billingDetails' = 'orderSummary';

    setActiveTab(tab: 'orderSummary' | 'billingDetails') {
        this.activeTab = tab;
    }
    billingDetails = {
        fullName: '',
        email: '',
        phone: '',
        address: '',
    };




    selectedOffer: any = null;
    searchOfferQuery = '';

    isMobile: Boolean = false;
    timer: any;
    countdown: any; // 1 minute 20 seconds

    orderSummary: any = {
        items: [],
    };

    bookingFee = 0;
    get totalAmount(): number {
        // //

        return this.orderSummary.items.reduce(
            (acc: number, item: any) => acc + item.price,
            0
        );
    }



    showOfferModal() {
        const modalElement = document.getElementById('offerModal');
        if (modalElement) {
            const modal = new bootstrap.Modal(modalElement);
            modal.show();
        }
    }

    selectOffer(offer: any) {
        this.selectedOffer = offer;
    }

    applySelectedOffer() {
        if (!this.selectedOffer) return;
        // Optionally do something when offer applied
        const modalElement = document.getElementById('offerModal');
        if (modalElement) {
            const modal = bootstrap.Modal.getInstance(modalElement);
            modal?.hide();
        }
    }

    // startTimerIfStep4() {
    //
    // if (this.activeStep == 4) {
    //
    // this.clearTimer(); // clear previous timer
    // this.countdown = 300; // reset countdown here!
    // this.timer = setInterval(() => {
    // this.countdown--;

    // if (this.countdown == 0) {
    // this.goBackToPreviousStep();
    // this.clearTimer();
    // }
    // }, 1000);
    // } else {
    // this.clearTimer();
    // }
    // }

    startTimerIfStep4() {
        if (this.activeStep == 4) {
            this.clearTimer(); // Clear any previous timer
            this.countdown = 240; // Reset timer to 4 minutes

            const duration = this.countdown * 1000; // milliseconds
            const startTime = performance.now();

            this.timer = setInterval(() => {
                const elapsed = performance.now() - startTime;
                const remaining = Math.max(0, Math.floor((duration - elapsed) / 1000));
                this.countdown = remaining;

                if (remaining == 0) {
                    this.goBackToPreviousStep();
                    this.clearTimer();
                }
            }, 1000);
        } else {
            this.clearTimer();
        }
    }

    // updateTimerDisplay() {
    // const minutes = Math.floor(this.countdown / 60);
    // const seconds = this.countdown % 60;
    // const pad: any = (n: number) => (n < 10 ? '0' + n : n);

    // const el: any = (id: string) => document.getElementById(id);

    // if (el('minutes') && el('minutes').children.length > 0)
    // el('minutes')!.children[0].textContent = pad(minutes);

    // if (el('seconds') && el('seconds').children.length > 0)
    // el('seconds')!.children[0].textContent = pad(seconds);
    // }

    backFromQueue() {

        try {
            this.location.back();
        } catch (error) {
            this.router.navigate(['/home'], { replaceUrl: true }); // fallback
        }
        // console.log('payload', payload);
        // if (this.N_EVENT_SCHEDULE_ID != undefined && this.N_EVENT_ID != undefined && this.N_EVENT_SCHEDULE_ID != null && this.N_EVENT_ID != null) {
        //     var payload: any = {
        //         SESSION_KEY: this.SESSION_ID,
        //         TEMP_UNIQUE_ID: localStorage.getItem('deviceId'),
        //         EVENT_SCHEDULE_ID: this.N_EVENT_SCHEDULE_ID,
        //         EVENT_ID: this.N_EVENT_ID
        //     }
        //     this.apiService.removequeue(payload).subscribe({
        //         next: (successCode: any) => {
        //             try {
        //                 this.location.back();
        //             } catch (error) {
        //                 this.router.navigate(['/home']); // fallback
        //             }
        //         }
        //     });
        // } else {

        //     if (this.eventID != undefined && this.eventID != null && this.EVENT_SCHEDULE_ID != undefined && this.EVENT_SCHEDULE_ID != null)
        //         var payload: any = {
        //             TEMP_UNIQUE_ID: localStorage.getItem('deviceId'),
        //             SESSION_KEY: this.SESSION_ID,
        //             "EVENT_ID": this.eventID,
        //             "EVENT_SCHEDULE_ID": this.EVENT_SCHEDULE_ID
        //         }
        //     this.apiService.removequeue(payload).subscribe({
        //         next: (successCodes: any) => {
        //             try {
        //                 this.location.back();
        //             } catch (error) {
        //                 this.router.navigate(['/home']); // fallback
        //             }
        //         }
        //     });
        // }
    }

    removefromQueue() {

        const tempid = localStorage.getItem('deviceId');
        
        if (this.N_EVENT_SCHEDULE_ID != undefined && this.N_EVENT_ID != undefined && this.N_EVENT_SCHEDULE_ID != null && this.N_EVENT_ID != null) {
            var repayload: any = {
                SESSION_KEY: this.SESSION_ID,
                TEMP_UNIQUE_ID: tempid,
                EVENT_SCHEDULE_ID: this.N_EVENT_SCHEDULE_ID,
                EVENT_ID: this.N_EVENT_ID
            }

            this.apiService.removequeue(repayload).subscribe({
                next: (successCode: any) => {
                    sessionStorage.removeItem('queuenumber');
                }
            });
        }
        else {
            if (this.eventID != undefined && this.eventID != null && this.EVENT_SCHEDULE_ID != undefined && this.EVENT_SCHEDULE_ID != null)
                var repayload2: any = {
                    TEMP_UNIQUE_ID: tempid,
                    SESSION_KEY: this.SESSION_ID,
                    "EVENT_ID": this.eventID,
                    "EVENT_SCHEDULE_ID": this.EVENT_SCHEDULE_ID
                }

            this.apiService.removequeue(repayload2).subscribe({
                next: (successCodes: any) => {
                    sessionStorage.removeItem('queuenumber');
                }
            });
        }

    }

    goBackToPreviousStep() {
        this.stopAllTimers();
        this.loadBookingFlag = true;

        const modal1 = document.getElementById('offerModallllll');
        if (modal1) {
            const bootstrapModal1 = bootstrap.Modal.getInstance(modal1) || new bootstrap.Modal(modal1);
            bootstrapModal1.hide();
        }
        // this.router.navigate(['/home']).then(() =>
        // window.location.reload()
        if (this.is_event_heavy || this.IS_QUEUE_ENABLED == true) {
            this.removefromQueue();
        }

        this.handleAllRemovalAndRelease()
        // );

        // this.activeStep = 3;
        // this.previous();
    }

    clearTimer() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        } else {
            this.timer = null
        }
    }

    selectedPaymentMethod: string = 'CODD'; // Default Payment Mode
    RAZOR_PAY_KEY = environment.RAZOR_PAY_KEY; // Razorpay API Key

    onSubmitBillingForm(form: NgForm) {
        if (form.valid && this.activeTab == 'billingDetails') {
            const billing = this.billingDetails;

            const finalAmount = this.totalAmount + this.bookingFee;
            // const cartId = this.cartId; // Ensure this is set properly

            const options: any = {
                key: this.RAZOR_PAY_KEY,
                amount: finalAmount * 100, // Amount in paise
                currency: 'INR',
                name: billing.fullName,
                phone: billing.phone,
                description: 'Order Payment',
                notes: {
                    Time: this.toMySQLTime(this.selectedTime),
                    Date: this.formatToDDMMYYYY111(this.selectedDate),
                    Venue: this.selectedVenue.name,
                    City: this.selectedVenue.CITY_NAME,
                    ShowName: this.eventname,
                    CouponCode: this.paymentdata?.coupon_details ? this.paymentdata?.coupon_details['CODE'] : null,
                    CouponDiscount: this.paymentdata?.coupon_details ? this.paymentdata?.coupon_details['COUPON_DISCOUNT'] : 0,
                    MembershipName: this.selectedmembership?.NAME || null,
                    DiscountType: this.selectedmembership?.DISCOUNT_TYPE || null,
                    MebershipDiscount: this.selectedmembership?.DISCOUNT_VALUE || 0,

                },
                handler: async (data: any) => {
                    const paymentPayload = {
                        // CART_ID: cartId,
                        ORDER_ID: null,
                        // CUSTOMER_ID: this.user?.ID,
                        MOBILE_NUMBER: billing.phone,
                        PAYMENT_FOR: 'O',
                        PAYMENT_MODE: 'O',
                        PAYMENT_TYPE: 'O',
                        // TRANSACTION_DATE: moment().format('YYYY-MM-DD'),
                        TRANSACTION_ID: data.razorpay_payment_id,
                        TRANSACTION_STATUS: 'Success',
                        TRANSACTION_AMOUNT: finalAmount,
                        PAYLOAD: options,
                        RESPONSE_DATA: data,
                        RESPONSE_CODE: 200,
                        MERCHENT_ID: this.RAZOR_PAY_KEY,
                        RESPONSE_MESSAGE: 'Transaction success',
                        CLIENT_ID: 1,
                        BILLING_DETAILS: {
                            FULL_NAME: billing.fullName,
                            EMAIL: billing.email,
                            PHONE: billing.phone,
                            ADDRESS: billing.address,
                        },
                    };

                    // Call backend API to save payment details
                    // this.apiservice.addPaymentTransactions(paymentPayload).subscribe({
                    // next: (response: any) => {
                    // if (response?.code == 200) {
                    // this.message.success('Payment successful. Your order has been placed!', '');
                    // } else {
                    // this.message.error('Payment successful, but order processing failed.', '');
                    // }
                    // },
                    // error: () => {
                    // this.message.error('Something went wrong while processing the payment.', '');
                    // }
                    // });
                },
                modal: {
                    ondismiss: function () {
                        // enable scroll again if needed
                        document.body.style.overflow = 'auto';
                    },
                    escape: true, // allow ESC key to close
                    backdropclose: true, // allow clicking outside to close
                },
                prefill: {
                    name: billing.fullName,
                    email: billing.email,
                    contact: billing.phone,
                },
                theme: {
                    color: '#3399cc',
                },
            };

            const razorpay3 = new Razorpay(options);
            razorpay3.open();
        } else {
            form.control.markAllAsTouched();
        }
    }

    alphaOnly(event: any) {
        event = event ? event : window.event;
        var charCode = event.which ? event.which : event.keyCode;
        if (
            charCode > 32 &&
            (charCode < 65 || charCode > 90) &&
            (charCode < 97 || charCode > 122)
        ) {
            return false;
        }
        return true;
    }
    //------------------------------------- step 4 ------------------------------------- //

    //------------------------------------- footer ------------------------------------- //
    allpayyload: any
    isStepOneValid(): boolean {
        return this.selectedDate != null && this.selectedTime != null;
    }

    // --- NEW VALIDATION FOR STEP 2 ---
    isStepTwoValid(): boolean {
        return this.ticketQuantity > 0; // At least one ticket must be selected
    }
    inprocessseats: any = []
    BENEFIT_APPLY = false;
    TEMP_HOLD_ID: any = 0;
    proceed() {
        this.loadBookingFlag = true;
        if (this.activeStep == 1) {
            this.activeStep = 2;
            this.clearTimer();
            this.loadBookingFlag = false;
            this.selectedSeats1 = [];

        } else if (this.activeStep == 2) {
            // this.activeStep = 3;
            // console.log('here', this.selectedTime, this.storetime)
            if (this.selectedTime) {

                this.selectTime1(this.storetime)
                // this.getDataForBooking(this.eventscheduleid);
                this.clearTimer();
            }

            this.selectedSeats1 = [];
        } else if (this.activeStep == 3) {
            this.coupanapplies = false;
            this.applycode = '';
            this.selectedcupon = [];
            if (this.Hoisting_Type == 'U') {
                const selectedTickets = this.tickets.filter((t) => t.QTY > 0);
                this.orderSummary.items = selectedTickets.map((ticket) => ({
                    event: ticket.NAME,
                    quantity: ticket.QTY,
                    price: ticket.PRICE * ticket.QTY,
                    id: ticket.id,
                    sectionprice: ticket.PRICE,
                    booked: ticket.BOOKED,
                    available: ticket.AVAILABLE,
                    capacity: ticket.CAPACITY,
                    BOOKING_FEE: Number(ticket.BOOKING_FEE || 0),
                    BOOKING_FEE_TYPE: ticket.BOOKING_FEE_TYPE,
                    TOTAL_BOOKED: Number(ticket.TOTAL_BOOKED || 0),
                    REGULAR_BOOKED: Number(ticket.REGULAR_BOOKED || 0),
                    PLAN_BOOKED: Number(ticket.PLAN_BOOKED || 0),
                    PERCENT_SOLD: (Number(ticket.AVAILABLE_SEATS || 0) > 0
                        ? ((Number(ticket.TOTAL_BOOKED || 0) / Number(ticket.AVAILABLE_SEATS || 0)) * 100).toFixed(2)
                        : "0.00")
                }));
            } else if (this.Hoisting_Type == 'S') {
                const selectedTickets = this.selectedSeat.filter((t) => t.QTY > 0);
                this.orderSummary.items = selectedTickets.map((ticket) => ({
                    event: ticket.NAME,
                    quantity: ticket.QTY,
                    price: ticket.PRICE * ticket.QTY,
                    sectionprice: ticket.PRICE,
                    id: ticket.id,
                    booked: ticket.QTY,
                    available: ticket.AVAILABLE,
                    capacity: ticket.CAPACITY,
                }));
            } else if (this.Hoisting_Type == 'C') {
                const selectedTickets = this.selectedSeats1.filter((t) => t.QTY > 0);
                this.orderSummary.items = selectedTickets.map((ticket) => ({
                    event: ticket.NAME,
                    quantity: ticket.length,
                    price: ticket[0]?.SP * ticket.length,
                    id: ticket.id,
                    subname: ticket[0].SG,
                    booked: ticket.length,
                    "is_reserved": ticket?.PR,
                }));
                //
            }
            this.iscancelled = true;
            if (this.Hoisting_Type == 'C') {
                const ticketMap = new Map<string, { quantity: number; totalPrice: number, BF: string, BT: string }>();
                this.groupedSeats.forEach((section: { SN: any; BF: any, BT: any, seats: any[]; }) => {
                    const sectionName = section.SN;
                    section.seats.forEach((seat: { SP: any; SG: any; }) => {
                        const price = Number(seat.SP);
                        if (ticketMap.has(sectionName)) {
                            const data = ticketMap.get(sectionName)!;
                            data.quantity += 1;
                            data.totalPrice += price;
                        } else {
                            ticketMap.set(sectionName, { quantity: 1, totalPrice: price, BF: section.BF, BT: section.BT });
                        }
                    });
                });
                const TICKETS = Array.from(ticketMap.entries()).map(([sectionName, data]) => ({
                    TYPE: sectionName,
                    PRICE: data.totalPrice,
                    QUANTITY: data.quantity,
                    BF: data.BF,
                    BT: data.BT
                }));


                const seatGroups = new Map<string, any>();
                var selectedSeats11111 = this.selectedSeats1;
                // console.log(selectedSeats11111);

                selectedSeats11111.forEach(seat => {
                    const key = `${seat.SN}_${seat.SP}`;
                    const seatEntry = { seat: `${seat.RN}-${seat.N}`, price: Number(seat.SP), SUB_SECTION_NAME: seat.SG, SEAT_TYPE: seat.ST, booking_fee_type: seat.BT, booking_fee: Number(seat.BF || 0), is_reserved: seat.PR };
                    // console.log(seatEntry);
                    if (!seatGroups.has(key)) {
                        seatGroups.set(key, {
                            event: seat.SN,
                            price: Number(seat.SP),
                            booked: 1,
                            seats: [seatEntry],
                        });
                    } else {
                        const group = seatGroups.get(key);
                        group.booked += 1;
                        group.seats.push(seatEntry);
                    }
                });
                var seatGroupsArray = Array.from(seatGroups.values());
                const bookingPayloaddddd = seatGroupsArray.map(
                    (item: any) => {
                        return {
                            SEAT_NUMBERS: item.seats,
                            TYPE: item.event,
                            QUANTITY: item.booked,
                            "is_reserved": item.is_reserved
                        };
                    }
                );
                var reserved_seats = false;
                if (this.selectedmembership?.ID) {
                    bookingPayloaddddd.forEach((item2: any) => {
                        item2.SEAT_NUMBERS.forEach((item: any) => {
                            if (item.is_reserved == 1) {
                                reserved_seats = true;
                            }
                        })
                    })
                }
                const MAIN_EVENT_NAME = sessionStorage.getItem('maineventname') == undefined || sessionStorage.getItem('maineventname') == 'undefined' || sessionStorage.getItem('maineventname') == 'null' || sessionStorage.getItem('maineventname') == '' ? null : sessionStorage.getItem('maineventname');
                const MAIN_EVENT_ID = sessionStorage.getItem('maineventid') == undefined || sessionStorage.getItem('maineventid') == 'undefined' || sessionStorage.getItem('maineventid') == 'null' || sessionStorage.getItem('maineventid') == '' ? null : sessionStorage.getItem('maineventid');


                this.allpayyload = {
                    MAIN_EVENT_NAME,
                    MAIN_EVENT_ID,
                    VENUE_STATE_ID: this.selectedVenue.VENUE_STATE_ID,
                    EVENT_DETAIL_ID: this.EVENT_SCHEDULE_ID,
                    TICKETS: TICKETS,
                    HOISTING_TYPE: this.Hoisting_Type,
                    EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                    NO_OF_SEATS: this.selectedSeatCount,
                    SEAT_NUMBERS: this.selectedSeatsIndex.join(','),
                    SEAT_IDS: this.selectedSeatsIDs.toString(),
                    TEMP_UNIQUE_ID: localStorage.getItem('deviceId'),
                    SESSION_ID: this.SESSION_ID,
                    TICKETS_CHARTED: bookingPayloaddddd,
                    IS_PLAN_USED: !!this.selectedmembership?.ID,
                    IS_RESERVED: reserved_seats,
                    "PLAN_ID": this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != '' ? this.selectedmembership.ID : null,
                    USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                    VENUE_ID: this.selectedVenue?.id,
                    EVENT_ID: this.eventID,
                    SHOW_TIME: this.toMySQLTime(this.selectedTime),
                    SHOW_DATE: this.formatToDDMMYYYY111(this.selectedDate),
                    USER_RESERVED_TICKET_COUNT: this.USER_RESERVED_TICKET_COUNT,
                    PLAN_NAME: this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != '' ? this.selectedmembership?.NAME : '',
                    VENUE_NAME: this.selectedVenue.name,
                    EXTRA_INFORMATION_DATA: this.EXTRA_INFORMATION_DATA ? JSON.stringify(this.EXTRA_INFORMATION_DATA) : ''
                };

                // var obj = {
                //     "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                //     "LOG_TYPE": "INFO",
                //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                //     "LOG_TEXT": "User seat selected",
                //     "USER_DATA": JSON.stringify(this.allpayyload)
                // }

                // this.apiService.actionLogsAdd(obj).subscribe({
                //     next: (data: any) => {
                //     }
                // });

                this.apiService.getpaymentdataCharted(this.allpayyload).subscribe({
                    next: (responseeeeee: any) => {

                        if (responseeeeee.TEMP_UNIQUE_ID != undefined && responseeeeee.TEMP_UNIQUE_ID != null && responseeeeee.TEMP_UNIQUE_ID != '' && responseeeeee.TEMP_UNIQUE_ID != ' ')
                            localStorage.setItem('deviceId', responseeeeee.TEMP_UNIQUE_ID);
                        // let deviceId = localStorage.getItem('deviceId');
                        var res = Object.assign({}, responseeeeee)
                        if (res.hasOwnProperty('data')) {
                            delete res.data;
                        }

                        var obj = {
                            "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                            "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                            "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                            "LOG_TYPE": "INFO",
                            "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                            "LOG_TEXT": "User seat selection api response",
                            "USER_DATA": JSON.stringify({
                                'request': res,
                                'response': responseeeeee
                            })
                        }

                        this.apiService.actionLogsAdd(obj).subscribe({
                            next: (data: any) => {
                            }
                        });
                        // if (deviceId == undefined || deviceId == null || deviceId == '' || deviceId == ' ') {

                        // }
                        if (responseeeeee?.code == 200) {
                            //
                            this.stopTimer();
                            this.BENEFIT_APPLY = responseeeeee.BENEFIT_APPLY;
                            this.TEMP_HOLD_ID = responseeeeee.TEMP_HOLD_ID;
                            this.paymentdata = responseeeeee;
                            this.paymentdata.finalAmountwords =
                                this.commonFunction.amountInWords(this.paymentdata.finalAmount);
                            this.loadBookingFlag = false;

                            this.activeStep = 4;
                            this.startTimerIfStep4();
                        } else if (responseeeeee?.code == 300) {
                            this.toastr.info(responseeeeee.message, 'Info');
                            if (this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != null && this.selectedmembership?.ID != '') {
                                this.clearmembershipnew();
                            }
                            this.activeStep = 3;
                            this.clearTimer();
                            this.selectedSeatsIndex = [];
                            this.selectedSeatsIDs = [];
                            this.selectedmembership = []
                            this.planselecteduseddata = []
                            this.draftselectedmember = []
                            this.selectedSeats1 = [];
                            this.SCREEN_MASTER.LAYOUT_JSON = responseeeeee.data
                                ? this.convertWebsiteJsonToAdminFormat(responseeeeee.data)
                                : this.dummylayoutforcharted;
                            if (
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SW == undefined ||
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SW == null
                            ) {
                                this.SCREEN_MASTER.LAYOUT_JSON[0].SW = 200;
                            }

                            if (
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SL == undefined ||
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SL == null
                            ) {
                                this.SCREEN_MASTER.LAYOUT_JSON[0].SL = this.maxWidth / 2 - 100;
                            }

                            this.dummylayoutforcharted = [...this.SCREEN_MASTER.LAYOUT_JSON];

                            this.getSectionData();

                            this.loadBookingFlag = false;
                        }
                        else if (responseeeeee?.code == 405) {
                            this.iscancelled = true;
                            const modal = new bootstrap.Modal(document.getElementById('selectSeatCountModalformodelll')!);
                            modal.show();
                        }
                        else if (responseeeeee?.code == 404) {
                            if (this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != null && this.selectedmembership?.ID != '') {
                                this.clearmembershipnew();
                            }
                            this.toastr.info(responseeeeee.message, 'Info');
                            this.activeStep = 3;
                            this.clearTimer();
                            this.selectedSeatsIndex = [];
                            this.selectedSeatsIDs = [];
                            this.selectedmembership = []
                            this.planselecteduseddata = []
                            this.draftselectedmember = []
                            this.selectedSeats1 = [];
                            this.SCREEN_MASTER.LAYOUT_JSON = responseeeeee.data
                                ? this.convertWebsiteJsonToAdminFormat(responseeeeee.data)
                                : this.dummylayoutforcharted;
                            if (
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SW == undefined ||
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SW == null
                            ) {
                                this.SCREEN_MASTER.LAYOUT_JSON[0].SW = 200;
                            }

                            if (
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SL == undefined ||
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SL == null
                            ) {
                                this.SCREEN_MASTER.LAYOUT_JSON[0].SL = this.maxWidth / 2 - 100;
                            }

                            this.dummylayoutforcharted = [...this.SCREEN_MASTER.LAYOUT_JSON];
                            this.getSectionData();

                            this.loadBookingFlag = false;
                        }
                        else if (responseeeeee?.code == 409) {

                            this.toastr.info('Something went wrong!', 'Info');
                            this.activeStep = 3;
                            this.clearTimer();
                            this.clearSessionId();
                            this.SESSION_ID = this.generateTabSessionId();
                            this.selectedSeatsIndex = [];
                            this.selectedSeatsIDs = [];
                            this.selectedmembership = []
                            this.planselecteduseddata = []
                            this.draftselectedmember = []
                            this.selectedSeats1 = [];
                            this.SCREEN_MASTER.LAYOUT_JSON = responseeeeee.data
                                ? this.convertWebsiteJsonToAdminFormat(responseeeeee.data)
                                : this.dummylayoutforcharted;
                            if (
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SW == undefined ||
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SW == null
                            ) {
                                this.SCREEN_MASTER.LAYOUT_JSON[0].SW = 200;
                            }

                            if (
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SL == undefined ||
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SL == null
                            ) {
                                this.SCREEN_MASTER.LAYOUT_JSON[0].SL = this.maxWidth / 2 - 100;
                            }

                            this.dummylayoutforcharted = [...this.SCREEN_MASTER.LAYOUT_JSON];
                            this.getSectionData();

                            this.loadBookingFlag = false;
                        }
                        else {
                            this.loadBookingFlag = false;
                        }
                    },
                    error: () => {
                        this.loadBookingFlag = false;
                    },
                });
            } else {

                const MAIN_EVENT_NAME = sessionStorage.getItem('maineventname') == undefined || sessionStorage.getItem('maineventname') == 'undefined' || sessionStorage.getItem('maineventname') == 'null' || sessionStorage.getItem('maineventname') == '' ? null : sessionStorage.getItem('maineventname');
                const MAIN_EVENT_ID = sessionStorage.getItem('maineventid') == undefined || sessionStorage.getItem('maineventid') == 'undefined' || sessionStorage.getItem('maineventid') == 'null' || sessionStorage.getItem('maineventid') == '' ? null : sessionStorage.getItem('maineventid');

                this.allpayyload = {
                    "VENUE_STATE_ID": this.selectedVenue.VENUE_STATE_ID,
                    "EVENT_DETAIL_ID": this.EVENT_SCHEDULE_ID,
                    HOISTING_TYPE: this.Hoisting_Type,
                    "TICKETS": this.orderSummary.items.map((item: any) => ({
                        TYPE: item.event,// or item.type if that's the correct key
                        PRICE: item.price,
                        sectionprice: item.sectionprice,
                        QUANTITY: item.quantity,
                        BOOKING_FEE_TYPE: item.BOOKING_FEE_TYPE,
                        BOOKING_FEE: item.BOOKING_FEE
                    })),

                    MAIN_EVENT_NAME,
                    MAIN_EVENT_ID,
                    "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                    "NO_OF_SEATS": this.Hoisting_Type == 'S' ? this.selectedSeat.reduce((sum, t) => sum + t.QTY, 0) : this.tickets.reduce((sum, t) => sum + t.QTY, 0),
                    "SEAT_NUMBERS": JSON.stringify(
                        this.orderSummary.items.map((item: { event: any; price: any; quantity: any }) => ({
                            TYPE: item.event,
                            QUANTITY: item.quantity
                        }))
                    ),
                    "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                    SESSION_ID: this.SESSION_ID,
                    IS_PLAN_USED: !!this.selectedmembership?.ID,
                    "PLAN_ID": this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != '' ? this.selectedmembership.ID : null,
                    USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                    VENUE_ID: this.selectedVenue?.id,
                    EVENT_ID: this.eventID,
                    SHOW_TIME: this.toMySQLTime(this.selectedTime),
                    SHOW_DATE: this.formatToDDMMYYYY111(this.selectedDate),
                    USER_RESERVED_TICKET_COUNT: this.USER_RESERVED_TICKET_COUNT,
                    PLAN_NAME: this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != '' ? this.selectedmembership?.NAME : '',
                    VENUE_NAME: this.selectedVenue.name,
                    EXTRA_INFORMATION_DATA: this.EXTRA_INFORMATION_DATA ? JSON.stringify(this.EXTRA_INFORMATION_DATA) : '',
                }

                // var obj = {
                //     "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                //     "LOG_TYPE": "INFO",
                //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                //     "LOG_TEXT": "User seat selected",
                //     "USER_DATA": JSON.stringify(this.allpayyload)
                // }

                // this.apiService.actionLogsAdd(obj).subscribe({
                //     next: (data: any) => {
                //     }
                // });
                this.apiService.getpaymentdataUncharted(this.allpayyload).subscribe({
                    next: (response: any) => {
                        var res = Object.assign({}, response)
                        if (response.hasOwnProperty('data')) {
                            delete res.data;
                        }
                        if (response.TEMP_UNIQUE_ID != undefined && response.TEMP_UNIQUE_ID != null && response.TEMP_UNIQUE_ID != '' && response.TEMP_UNIQUE_ID != ' ')
                            localStorage.setItem('deviceId', response.TEMP_UNIQUE_ID);

                        var obj = {
                            "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                            "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                            "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                            "LOG_TYPE": "INFO",
                            "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                            "LOG_TEXT": "User got seat seletion response",
                            "USER_DATA": JSON.stringify({
                                'request': this.allpayyload,
                                'response': res
                            })
                        }

                        this.apiService.actionLogsAdd(obj).subscribe({
                            next: (data: any) => {
                            }
                        });
                        // let deviceId = localStorage.getItem('deviceId');
                        // if (deviceId == undefined || deviceId == null || deviceId == '' || deviceId == ' ') {
                        // localStorage.setItem('deviceId', response.TEMP_UNIQUE_ID);
                        // }
                        if (response?.code == 200) {
                            //
                            this.stopTimer();
                            this.paymentdata = response;
                            this.paymentdata.finalAmountwords = this.commonFunction.amountInWords(this.paymentdata.finalAmount);
                            this.activeStep = 4;
                            this.loadBookingFlag = false;
                            this.startTimerIfStep4()
                            this.BENEFIT_APPLY = response.BENEFIT_APPLY;
                            this.TEMP_HOLD_ID = response.TEMP_HOLD_ID;
                        } else if (response?.code == 300 || response?.code == 404) {
                            this.toastr.info(response.message, 'Info');

                            this.loadBookingFlag = false;
                            if (this.Hoisting_Type == 'U') {

                                const filteredSeats = JSON.parse(
                                    response.data
                                );
                                const seatData = filteredSeats.filter((item: any) =>
                                    (item.IS_DELETE == 1 || item.IS_DELETE == true) ||
                                        (item.IS_WEB_HIDE == 1 || item.IS_WEB_HIDE == true)
                                        ? false
                                        : true
                                );
                                seatData.sort((a: any, b: any) => Number(a.SEAT_PRICE) - Number(b.SEAT_PRICE));
                                this.tickets = []
                                // const seatData = response.data

                                // );
                                this.tickets = seatData.map((seat: any) => ({
                                    id: seat._id,
                                    NAME: seat.SEAT_TYPE_NAME,
                                    PRICE: Number(seat.SEAT_PRICE),
                                    QTY: 0,
                                    CAPACITY: Number(seat.CAPACITY || 0),
                                    BOOKED: 0,
                                    AVAILABLE: Number(seat.AVAILABLE_SEATS || 0) - Number(seat.TOTAL_BOOKED || 0),
                                    PLAN_SEATS: Number(seat.PLAN_SEATS || 0) - Number(seat.PLAN_BOOKED || 0),
                                    REGULAR_SEATS: Number(seat.REGULAR_SEATS || 0) - Number(seat.REGULAR_BOOKED || 0),
                                    MAX_TICKETS: Number(seat.MAX_TICKETS || 0),
                                    BOOKING_FEE: Number(seat.BOOKING_FEE || 0),
                                    BOOKING_FEE_TYPE: seat.BOOKING_FEE_TYPE,
                                    TOTAL_BOOKED: Number(seat.TOTAL_BOOKED || 0),
                                    REGULAR_BOOKED: Number(seat.REGULAR_BOOKED || 0),
                                    PLAN_BOOKED: Number(seat.PLAN_BOOKED || 0),
                                    PERCENT_SOLD: (Number(seat.AVAILABLE_SEATS || 0) > 0
                                        ? ((Number(seat.TOTAL_BOOKED || 0) / Number(seat.AVAILABLE_SEATS || 0)) * 100).toFixed(2)
                                        : "0.00"),

                                    AVAILABLE_SEATS: Number(seat.AVAILABLE_SEATS || 0),
                                    PLAN_SEATSss: Number(seat.PLAN_SEATS || 0) - Number(seat.PLAN_BOOKED || 0),
                                    REGULAR_SEATSss: Number(seat.REGULAR_SEATS || 0) - Number(seat.REGULAR_BOOKED || 0),

                                    reveredselectedseat: 0
                                }));
                                if (this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != null && this.selectedmembership?.ID != '') {
                                    this.clearmembershipnew();
                                } else {
                                    this.dummytickets = JSON.parse(JSON.stringify(this.tickets));
                                    this.selectedmembership = [];
                                    this.draftselectedmember = [];
                                }

                            }

                        } else if (response?.code == 409) {
                            this.toastr.info('Something went wrong!', 'Info');

                            this.loadBookingFlag = false;
                            if (this.Hoisting_Type == 'U') {

                                const filteredSeats = JSON.parse(
                                    response.data
                                );
                                const seatData = filteredSeats.filter((item: any) =>
                                    (item.IS_DELETE == 1 || item.IS_DELETE == true) ||
                                        (item.IS_WEB_HIDE == 1 || item.IS_WEB_HIDE == true)
                                        ? false
                                        : true
                                );
                                seatData.sort((a: any, b: any) => Number(a.SEAT_PRICE) - Number(b.SEAT_PRICE));
                                this.tickets = []
                                this.clearSessionId();
                                this.SESSION_ID = this.generateTabSessionId();
                                this.tickets = seatData.map((seat: any) => ({
                                    id: seat._id,
                                    NAME: seat.SEAT_TYPE_NAME,
                                    PRICE: Number(seat.SEAT_PRICE),
                                    QTY: 0,
                                    CAPACITY: Number(seat.CAPACITY || 0),
                                    BOOKED: 0,
                                    AVAILABLE: Number(seat.AVAILABLE_SEATS || 0) - Number(seat.TOTAL_BOOKED || 0),
                                    PLAN_SEATS: Number(seat.PLAN_SEATS || 0) - Number(seat.PLAN_BOOKED || 0),
                                    REGULAR_SEATS: Number(seat.REGULAR_SEATS || 0) - Number(seat.REGULAR_BOOKED || 0),
                                    MAX_TICKETS: Number(seat.MAX_TICKETS || 0),
                                    BOOKING_FEE: Number(seat.BOOKING_FEE || 0),
                                    BOOKING_FEE_TYPE: seat.BOOKING_FEE_TYPE,
                                    TOTAL_BOOKED: Number(seat.TOTAL_BOOKED || 0),
                                    REGULAR_BOOKED: Number(seat.REGULAR_BOOKED || 0),
                                    PLAN_BOOKED: Number(seat.PLAN_BOOKED || 0),
                                    PERCENT_SOLD: (Number(seat.AVAILABLE_SEATS || 0) > 0
                                        ? ((Number(seat.TOTAL_BOOKED || 0) / Number(seat.AVAILABLE_SEATS || 0)) * 100).toFixed(2)
                                        : "0.00"),

                                    AVAILABLE_SEATS: Number(seat.AVAILABLE_SEATS || 0),
                                    PLAN_SEATSss: Number(seat.PLAN_SEATS || 0) - Number(seat.PLAN_BOOKED || 0),
                                    REGULAR_SEATSss: Number(seat.REGULAR_SEATS || 0) - Number(seat.REGULAR_BOOKED || 0),

                                    reveredselectedseat: 0
                                }));

                                this.dummytickets = JSON.parse(JSON.stringify(this.tickets));
                                this.selectedmembership = [];
                                this.draftselectedmember = [];


                            }

                        }
                        else if (response?.code == 405) {
                            this.iscancelled = true;
                            const modal = new bootstrap.Modal(document.getElementById('selectSeatCountModalformodelll')!);
                            modal.show();
                        }
                        else {
                            this.selectedmembership = []
                            this.draftselectedmember = []
                            this.toastr.info(response.message, 'Info');
                            this.loadBookingFlag = false;
                        }
                    },
                    error: () => {
                        this.selectedmembership = []
                        this.draftselectedmember = []
                        this.loadBookingFlag = false;
                    }
                });

                // this.apiService.gettempraredata(newdataaa).subscribe({
                // next: (responseeeee: any) => {
                // if (responseeeee?.code == 200) {
                // this.inprocessseats = responseeeee.data
                // //
                // const deviceId = localStorage.getItem('deviceId');

                // var allInProcessSeats: any = this.inprocessseats.filter(
                // (seat: { TEMP_UNIQUE_ID: string | null; }) => seat.TEMP_UNIQUE_ID != deviceId
                // );

                // if (allInProcessSeats.length > 0) {

                // const inUseByType: { [type: string]: number } = {};

                // allInProcessSeats.forEach((entry: any) => {
                // try {
                // const seatStr = entry.SEAT_NUMBERS;


                // if (seatStr && typeof seatStr == 'string' && seatStr.trim().startsWith('[')) {
                // const seatArray = JSON.parse(seatStr.trim());

                // seatArray.forEach((seat: any) => {
                // const type = seat.TYPE;
                // const qty = seat.QUANTITY || 1;
                // inUseByType[type] = (inUseByType[type] || 0) + qty;
                // });
                // } else {
                // //console.warn('Skipped empty or invalid SEAT_NUMBERS:', seatStr);
                // }
                // } catch (err) {
                // //console.error('Invalid JSON in SEAT_NUMBERS:', entry.SEAT_NUMBERS, err);
                // }
                // });

                // let isSeatValid = true;
                // const errorMessages: string[] = [];

                // this.orderSummary.items.forEach((item: any) => {
                // const type = item.event;
                // const requestedQty = item.quantity;
                // const totalAvailable = item.available || 0;
                // const inUse = inUseByType[type] || 0;
                // const remaining = totalAvailable - inUse;

                // if (requestedQty > remaining) {
                // isSeatValid = false;
                // errorMessages.push(
                // `Not enough seats in ${type}. Requested: ${requestedQty}, Remaining: ${remaining}`
                // );
                // }
                // });

                // // STEP 3: Show error if needed
                // if (!isSeatValid) {
                // this.toastr.error(errorMessages.join('\n'));
                // this.loadBookingFlag = false;
                // return; // ⛔ Prevent further execution (booking)
                // } else {
                // this.apiService.getpaymentdata(this.allpayyload).subscribe({
                // next: (response: any) => {
                // if (response?.code == 200) {
                // //
                // this.paymentdata = response;
                // this.activeStep = 4;
                // this.loadBookingFlag = false;
                // this.startTimerIfStep4()
                // } else {
                // this.loadBookingFlag = false;
                // }
                // },
                // error: () => {
                // this.loadBookingFlag = false;
                // }
                // });
                // }

                // } else {

                // }


                // }
                // },
                // error: () => {

                // }
                // });
            }

            this.clearTimer();
        } else if (this.activeStep == 4) {
            this.clearTimer(); // Optional: stop the timer if user proceeds
            this.loadBookingFlag = false;
        }
        this.updateStepTitle();
        // }
    }

    showLoginModal() {
        var d = document.getElementById('loginmodaltrack') as HTMLElement;
        d.click();
    }

    openlogin() {
        this.closelogin.nativeElement.click();
        this.router.navigate(['/sign-in']);
    }
    paymentdata: any;

    // selectedPaymentMethod: string = 'COD'; // Default Payment Mode
    // RAZOR_PAY_KEY = 'rzp_test_SO1E5ovbNuNP0B'; // Razorpay API Key

    QR_CODE: any;
    BOOKING_CODE: any;

    proceedToPay() {
        this.iscancelled = false;
        if (this.applycode.length > 0 && !this.coupanapplies) {
            this.toastr.error('Please apply coupon first', 'Error');
            return;
        }
        if (this.checkforadd && !this.addinaldataaded) {
            this.toastr.error('Please add additional details first', 'Error');
            return;
        }


        this.clearTimer()
        this.loadBookingFlag = true;
        //
        const TEMP_UNIQUE_ID = localStorage.getItem('deviceId');
        const bookingPayload = this.orderSummary.items.map(
            (item: any, index: number) => ({

                TICKET_BOOKING_EVENT_ID: this.bookingMeta?.ID,
                USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                USER_TYPE: 'C',
                SEAT_NUMBERS: item.seats,
                SEAT_IDS: this.selectedSeatsIDs.toString(),
                AMOUNT: item.price,
                SECTION_NAME: item.event,
                EVENT_ID: this.eventID,
                NO_OF_TICKETS: item.booked,
                BOOKING_FEE: item.BOOKING_FEE,
                BOOKING_FEE_TYPE: item.BOOKING_FEE_TYPE
            })
        );


        const totalSeats = bookingPayload.reduce((sum: any, item: any) => sum + item.NO_OF_TICKETS, 0);

        const HOSTING_TYPE = this.Hoisting_Type;
        const VENUE_NAME = this.selectedVenue.name
        const VENUE_ID = this.selectedVenue.id
        const VENUE_SHORT_CODE = this.selectedVenue.venueShortCode
        const EVENT_NAME = this.eventname
        const EVENT_ID = this.eventID
        const EVENT_SHORT_CODE = this.eventShortCode
        const EVENT_SCHEDULE_ID = this.EVENT_SCHEDULE_ID
        const TRANSACTION_ID = ''
        const SHOW_TIME = this.toMySQLTime(this.selectedTime);
        const SHOW_DATE = this.formatToDDMMYYYY(this.selectedDate)

        const bodyyyyy = {
            BENEFIT_APPLY: this.BENEFIT_APPLY,
            TEMP_HOLD_ID: this.TEMP_HOLD_ID,
            IS_PLAN_USED: !!this.selectedmembership?.ID,
            HOSTING_TYPE,
            "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            BOOKING_DETAILS: bookingPayload,
            SEATIDS: this.selectedSeatsIDs.toString(),
            // CART_DETAILS: bookingPayload,
            // CART_MASTER: [{
            //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     MEMBER_NAME: this.memberId ? localStorage.getItem('NAME') : this.user.NAME,
            //     MEMBER_MOBILE: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
            //     MEMBER_EMAIL: this.memberId ? localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
            //     "NO_OF_SEATS": totalSeats,
            //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
            //     "BOOKING_STATUS": "C",
            //     "TOTAL_AMOUNT": this.paymentdata.finalAmount,
            //     SHOW_TIME: this.toMySQLTime(this.selectedTime),
            //     SHOW_DATE: this.formatToDDMMYYYY111(this.selectedDate),
            //     VENUE_NAME: this.selectedVenue.name,
            //     VENUE_CITY: this.selectedVenue.CITY_NAME,
            //     EVENT_NAME: this.eventname,
            //     COUPON_CODE: this.paymentdata?.coupon_details ? this.paymentdata?.coupon_details['CODE'] : null,
            //     COUPON_DISCOUNT: this.paymentdata?.coupon_details ? this.paymentdata?.coupon_details['COUPON_DISCOUNT'] : 0,
            //     MEMBERSHIP_DISCOUNT: this.paymentdata?.membertotalDiscount || 0,
            //     MEMBERSHIP_NAME: this.selectedmembership?.NAME || null,
            EXTRA_INFORMATION_DATA: this.EXTRA_INFORMATION_DATA ? JSON.stringify(this.EXTRA_INFORMATION_DATA) : '',
            //     PAYMENT_TRANSACTION_BODY: JSON.stringify({
            //         USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
            //         TEMP_UNIQUE_ID: localStorage.getItem('deviceId'),
            //         PAYMENT_FOR: 'O',
            //         PAYMENT_MODE: 'O',
            //         PAYMENT_TYPE: 'O',
            //         TRANSACTION_DATE: this.datepipe.transform(new Date(), 'yyyy-MM-dd'),
            //         TRANSACTION_ID: 0,
            //         TRANSACTION_STATUS: '',
            //         TRANSACTION_AMOUNT: this.paymentdata?.finalAmount,
            //         PAYLOAD: {
            //             key: this.RAZOR_PAY_KEY,
            //             amount: this.paymentdata?.finalAmount * 100, // Razorpay expects amount in paisa
            //             currency: 'INR',
            //             name: 'Ticket Khidakee',
            //             description: 'Order Payment',
            //             order_id: '',
            //             prefill: {
            //                 contact: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
            //                 email: this.memberId ? localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
            //                 name: this.memberId ? localStorage.getItem('NAME') : this.user.NAME,

            //             },
            //             timeout: 600,
            //         },
            //         RESPONSE_DATA: '',
            //         RESPONSE_CODE: '',
            //         MERCHENT_ID: this.RAZOR_PAY_KEY,
            //         RESPONSE_MESSAGE: '',
            //         CLIENT_ID: 1,
            //         SHOW_TIME: this.toMySQLTime(this.selectedTime),
            //         SHOW_DATE: this.formatToDDMMYYYY111(this.selectedDate),
            //         VENUE_NAME: this.selectedVenue.name,
            //         VENUE_CITY: this.selectedVenue.CITY_NAME,
            //         EVENT_NAME: this.eventname,
            //         RAZ_ORDER_ID: '',
            //         SESSION_ID: this.SESSION_ID,
            //     }),
            //     ADD_TICKET_BOOKING_BODY: JSON.stringify({
            //         EVENT_IMAGE: this.eventImage,
            //         seatIds: this.selectedSeatsIndex,
            //         SEAT_IDS: this.selectedSeatsIDs.toString(),
            //         userId: localStorage.getItem('deviceId'),
            //         BOOKING_CART_ID: '',
            //         BENEFIT_APPLY: this.BENEFIT_APPLY,
            //         AGE_GROUP: this.EVENT_AGE_GROUP,
            //         CGST: this.paymentdata?.CGST,
            //         CGSTPrice: this.paymentdata?.CGSTPrice,
            //         SGST: this.paymentdata?.SGST,
            //         SGSTPrice: this.paymentdata?.SGSTPrice,
            //         IGST: this.paymentdata?.IGST,
            //         IGSTPrice: this.paymentdata?.IGSTPrice,
            //         BOOKING_FEE: this.paymentdata?.bookingFeeRate,
            //         BOOKING_FEE_TYPE: this.paymentdata?.bookingFeeType,
            //         totalPrice: this.paymentdata?.totalPrice,
            //         finalAmount: this.paymentdata?.finalAmount,
            //         totalTaxPrice: this.paymentdata?.totalTaxPrice,
            //         TOTAL_BOOKING_FEE: this.paymentdata?.totalBookingFee,
            //         PAYMENT_METHOD: 'O',
            //         PAYMENT_PLATFORM: 'Website',
            //         USER_TYPE: 'C',
            //         RAZ_SIGNATURE: '',
            RAZ_ORDER_ID: '',
            //         bookings: bookingPayload,
            //         EXTRA_INFORMATION_DATA: this.EXTRA_INFORMATION_DATA ? JSON.stringify(this.EXTRA_INFORMATION_DATA) : '',
            //         USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
            //         USER_MOBILE: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
            //         USER_EMAIL: this.memberId ? localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
            //         USER_NAME: this.memberId ? localStorage.getItem('NAME') : this.user.NAME,
            ADDITIONAL_EMAIL_ID: this.addional.EMAIL,
            ADDITIONAL_USER_NAME: this.addional.NAME,
            ADDITIONAL_MOBILE_NO: this.addional.MOBILE,
            //         HOSTING_TYPE,
            //         discountedTickets: this.paymentdata?.discountedTickets,
            //         reservedCountByType: this.paymentdata?.reservedCountByType,
            //         VENUE_NAME, VENUE_SHORT_CODE,
            //         EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
            //         RESERVE_TICKET_NOS: this.paymentdata?.reservedTickets,
            //         IS_MEMBER: localStorage.getItem('IS_MEMBER') == "M" ? true : false,
            //         IS_PLAN_USED: !!this.selectedmembership?.ID,
            //         IS_COUPON_USED: this.coupanapplies,
            //         COUPON_DETAILS: this.paymentdata?.coupon_details,
            //         IS_RESERVED_TICKETS: this.selectedmembership?.IS_RESERVED_TICKETS,
            //         PLAN_ID: this.selectedmembership?.ID || null,
            //         PLAN_NAME: this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != '' ? this.selectedmembership?.NAME : '',
            //         TOTAL_DISCOUNT_RECIVED: this.paymentdata?.membertotalDiscount,
            //         TEMP_UNIQUE_ID: localStorage.getItem('deviceId'),
            //         BOOKING_DATE_START: this.BOOKING_DATE_START,
            //         BOOKING_DATE_END: this.BOOKING_DATE_END,
            //         CHECK_DATE_START: this.CHECK_DATE_START,
            //         EARLY_ACCESS_DATE: this.EARLY_ACCESS_DATE ? this.datepipe.transform(this.EARLY_ACCESS_DATE, 'yyyy-MM-dd HH:mm:ss') : null,
            //         USER_RESERVED_TICKET_COUNT: this.USER_RESERVED_TICKET_COUNT,
            //         EVENT_NAME, EVENT_SCHEDULE_ID, TRANSACTION_ID, VENUE_ID, EVENT_ID, EVENT_SHORT_CODE, SHOW_TIME, SHOW_DATE,
            //         TICKET_TYPE: this.selectedmembership?.ID ? "M" : "",
            //         DISCOUNT_TYPE: this.selectedmembership?.DISCOUNT_TYPE || null,
            //         DISCOUNT_VALUE: this.selectedmembership?.DISCOUNT_VALUE || 0,
            //         NAME: this.selectedmembership?.NAME || null,
            //         VENUE_CITY_NAME: this.selectedVenue.CITY_NAME,
            //         SESSION_ID: this.SESSION_ID,
            //     })
            // }

            // ],



            EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
            SESSION_ID: this.SESSION_ID,
            TEMP_UNIQUE_ID: TEMP_UNIQUE_ID,
            EVENT_IMAGE: this.eventImage,
            seatIds: this.selectedSeatsIndex,
            AGE_GROUP: this.EVENT_AGE_GROUP,
            RAZ_SIGNATURE: '',
            EVENT_SHORT_CODE,
            VENUE_SHORT_CODE,
            TRANSACTION_ID,
            EVENT_DETAILS_ID: EVENT_SCHEDULE_ID,
            TERMS_CONDITIONS: this.TERMS_CONDITIONS,
        }

        // var obj = {
        //     "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
        //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
        //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
        //     "LOG_TYPE": "INFO",
        //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
        //     "LOG_TEXT": "User cart creation",
        //     "USER_DATA": JSON.stringify(bodyyyyy)
        // }

        // this.apiService.actionLogsAdd(obj).subscribe({
        //     next: (data: any) => {
        //     }
        // });
        this.apiService.addCartDetailsdd(bodyyyyy).subscribe({
            next: (responseeeeeee: any) => {
                var obj = {
                    "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                    "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                    "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                    "LOG_TYPE": "INFO",
                    "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                    "LOG_TEXT": "User cart creation response",
                    "USER_DATA": JSON.stringify({
                        'request': bodyyyyy,
                        'response': responseeeeeee
                    })
                }

                this.apiService.actionLogsAdd(obj).subscribe({
                    next: (data: any) => {
                    }
                });
                if (responseeeeeee?.code == '200') {
                    var BOOKING_CART_ID = responseeeeeee.BOOKING_CART_ID;
                    this.paymentdata.finalAmount = responseeeeeee.finalAmount;
                    if (responseeeeeee.totalAmount > 0) {

                        const options2 = {
                            key: this.RAZOR_PAY_KEY,
                            amount: responseeeeeee.totalAmount * 100, // Razorpay expects amount in paisa
                            currency: 'INR',
                            name: 'Ticket Khidakee',
                            description: 'Order Payment',
                            order_id: responseeeeeee.RAZ_ORDER_ID,
                            prefill: {
                                contact: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                email: this.memberId ? localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
                                name: this.memberId ? localStorage.getItem('NAME') : this.user.NAME,

                            },
                            notes: {
                                Time: this.toMySQLTime(this.selectedTime),
                                Date: this.formatToDDMMYYYY111(this.selectedDate),
                                Venue: this.selectedVenue.name,
                                City: this.selectedVenue.CITY_NAME,
                                ShowName: this.eventname,
                                CouponCode: this.paymentdata?.coupon_details ? this.paymentdata?.coupon_details['CODE'] : null,
                                CouponDiscount: this.paymentdata?.coupon_details ? this.paymentdata?.coupon_details['COUPON_DISCOUNT'] : 0,
                                MembershipName: this.selectedmembership?.NAME || null,
                                DiscountType: this.selectedmembership?.DISCOUNT_TYPE || null,
                                MebershipDiscount: this.selectedmembership?.DISCOUNT_VALUE || 0,

                            },
                            timeout: 600,
                            handler: async (data: any) => {


                                const body = {
                                    // CART_ID: cartId,
                                    // ORDER_ID: null,
                                    USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                                    // MOBILE_NUMBER: this.user?.MOBILE_NO,
                                    PAYMENT_FOR: 'O',
                                    PAYMENT_MODE: 'O',
                                    PAYMENT_TYPE: 'O',
                                    TRANSACTION_DATE: this.datepipe.transform(new Date(), 'yyyy-MM-dd'),
                                    TRANSACTION_ID: data.razorpay_payment_id,
                                    TRANSACTION_STATUS: 'Success',
                                    TRANSACTION_AMOUNT: this.paymentdata?.finalAmount,
                                    PAYLOAD: options2,
                                    RESPONSE_DATA: data,
                                    RESPONSE_CODE: 200,
                                    MERCHENT_ID: this.RAZOR_PAY_KEY,
                                    RESPONSE_MESSAGE: 'Transaction success',
                                    CLIENT_ID: 1,
                                    SHOW_TIME: this.toMySQLTime(this.selectedTime),
                                    SHOW_DATE: this.formatToDDMMYYYY111(this.selectedDate),
                                    VENUE_NAME: this.selectedVenue.name,
                                    VENUE_CITY: this.selectedVenue.CITY_NAME,
                                    EVENT_NAME: this.eventname,
                                    RAZ_ORDER_ID: responseeeeeee.RAZ_ORDER_ID,
                                    SESSION_ID: this.SESSION_ID,
                                    EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                                    MEMBERSHIP_PURCHASE: 0,
                                    EVENT_SCHEDULE_ID: this.EVENT_SCHEDULE_ID,
                                    EVENT_ID: this.eventID,
                                    TEMP_UNIQUE_ID: TEMP_UNIQUE_ID,
                                    BOOKING_DETAILS: bookingPayload,
                                    SEATIDS: this.selectedSeatsIDs.toString(),
                                    HOSTING_TYPE: this.Hoisting_Type
                                };

                                // var obj = {
                                //     "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                //     "LOG_TYPE": "INFO",
                                //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                //     "LOG_TEXT": "Payment Entry",
                                //     "USER_DATA": JSON.stringify(body)
                                // }

                                // this.apiService.actionLogsAdd(obj).subscribe({
                                //     next: (data: any) => {
                                //     }
                                // });
                                setTimeout(() => {
                                    this.apiService.addPaymentTransactions(body).subscribe({
                                        next: (response: any) => {
                                            var obj = {
                                                "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                "LOG_TYPE": "INFO",
                                                "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                "LOG_TEXT": "Payment Entry Response",
                                                "USER_DATA": JSON.stringify({
                                                    'request': body,
                                                    'response': response
                                                })
                                            }

                                            this.apiService.actionLogsAdd(obj).subscribe({
                                                next: (data: any) => {
                                                }
                                            });

                                            if (response?.code == '200' || response?.code == '201') {



                                                // const HOSTING_TYPE = this.Hoisting_Type;
                                                // const VENUE_NAME = this.selectedVenue.name
                                                // const VENUE_ID = this.selectedVenue.id
                                                // const VENUE_SHORT_CODE = this.selectedVenue.venueShortCode
                                                // const EVENT_NAME = this.eventname
                                                // const EVENT_ID = this.eventID
                                                // const EVENT_SHORT_CODE = this.eventShortCode
                                                // const EVENT_SCHEDULE_ID = this.EVENT_SCHEDULE_ID
                                                const TRANSACTION_ID = body.TRANSACTION_ID
                                                // const SHOW_TIME = this.toMySQLTime(this.selectedTime);
                                                // const SHOW_DATE = this.formatToDDMMYYYY(this.selectedDate)
                                                // let bookings = bookingPayload;

                                                const payload = {
                                                    // EVENT_IMAGE: this.eventImage,
                                                    // seatIds: this.selectedSeatsIndex,
                                                    // SEAT_IDS: this.selectedSeatsIDs.toString(),
                                                    // userId: localStorage.getItem('deviceId'),
                                                    // BOOKING_CART_ID: BOOKING_CART_ID,
                                                    // AGE_GROUP: this.EVENT_AGE_GROUP,
                                                    // CGST: this.paymentdata?.CGST,
                                                    // CGSTPrice: this.paymentdata?.CGSTPrice,
                                                    // SGST: this.paymentdata?.SGST,
                                                    // SGSTPrice: this.paymentdata?.SGSTPrice,
                                                    // IGST: this.paymentdata?.IGST,
                                                    // IGSTPrice: this.paymentdata?.IGSTPrice, 
                                                    // totalPrice: this.paymentdata?.totalPrice,
                                                    // finalAmount: this.paymentdata?.finalAmount,
                                                    // totalTaxPrice: this.paymentdata?.totalTaxPrice,
                                                    // TOTAL_BOOKING_FEE: this.paymentdata?.totalBookingFee,
                                                    // PAYMENT_METHOD: 'O',
                                                    // PAYMENT_PLATFORM: 'Website',
                                                    // USER_TYPE: 'C', 
                                                    razOrderID: data?.razorpay_order_id,
                                                    // bookings,
                                                    // BENEFIT_APPLY: this.BENEFIT_APPLY,
                                                    TEMP_HOLD_ID: this.TEMP_HOLD_ID,
                                                    EXTRA_INFORMATION_DATA: this.EXTRA_INFORMATION_DATA ? JSON.stringify(this.EXTRA_INFORMATION_DATA) : '',
                                                    // USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                                                    // USER_MOBILE: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                    // USER_EMAIL: this.memberId ? localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
                                                    // USER_NAME: this.memberId ? localStorage.getItem('NAME') : this.user.NAME,
                                                    ADDITIONAL_EMAIL_ID: this.addional.EMAIL,
                                                    ADDITIONAL_USER_NAME: this.addional.NAME,
                                                    ADDITIONAL_MOBILE_NO: this.addional.MOBILE,
                                                    // discountedTickets: this.paymentdata?.discountedTickets,
                                                    // reservedCountByType: this.paymentdata?.reservedCountByType,
                                                    // VENUE_NAME, VENUE_SHORT_CODE,  
                                                    // IS_MEMBER: localStorage.getItem('IS_MEMBER') == "M" ? true : false,
                                                    // IS_PLAN_USED: !!this.selectedmembership?.ID,
                                                    // IS_COUPON_USED: this.coupanapplies,
                                                    // COUPON_DETAILS: this.paymentdata?.coupon_details,
                                                    // IS_RESERVED_TICKETS: this.selectedmembership?.IS_RESERVED_TICKETS,
                                                    // PLAN_ID: this.selectedmembership?.ID || null,
                                                    // PLAN_NAME: this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != '' ? this.selectedmembership?.NAME : '',
                                                    // TOTAL_DISCOUNT_RECIVED: this.paymentdata?.membertotalDiscount, 
                                                    // BOOKING_DATE_START: this.BOOKING_DATE_START,
                                                    // BOOKING_DATE_END: this.BOOKING_DATE_END,
                                                    // CHECK_DATE_START: this.CHECK_DATE_START,
                                                    // EARLY_ACCESS_DATE: this.EARLY_ACCESS_DATE ? this.datepipe.transform(this.EARLY_ACCESS_DATE, 'yyyy-MM-dd HH:mm:ss') : null,
                                                    // USER_RESERVED_TICKET_COUNT: this.USER_RESERVED_TICKET_COUNT,
                                                    // EVENT_NAME, EVENT_SCHEDULE_ID, 
                                                    //  VENUE_ID, EVENT_ID, EVENT_SHORT_CODE, SHOW_TIME, SHOW_DATE,
                                                    // TICKET_TYPE: this.selectedmembership?.ID ? "M" : "", 
                                                    // DISCOUNT_VALUE: this.selectedmembership?.DISCOUNT_VALUE || 0,
                                                    // NAME: this.selectedmembership?.NAME || null,
                                                    // VENUE_CITY_NAME: this.selectedVenue.CITY_NAME, 


                                                    SESSION_ID: this.SESSION_ID,
                                                    EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                                                    TEMP_UNIQUE_ID: TEMP_UNIQUE_ID,
                                                    HOSTING_TYPE,
                                                    RESERVE_TICKET_NOS: this.paymentdata?.reservedTickets,
                                                    TRANSACTION_ID,
                                                    RAZ_SIGNATURE: data?.razorpay_signature,
                                                    DISCOUNT_TYPE: this.selectedmembership?.DISCOUNT_TYPE || null,
                                                    BOOKING_FEE: this.paymentdata?.bookingFeeRate,
                                                    BOOKING_FEE_TYPE: this.paymentdata?.bookingFeeType,
                                                    TERMS_CONDITIONS: this.TERMS_CONDITIONS,
                                                };

                                                if (response?.code == '201') {
                                                    this.BOOKING_CODE = response.BOOKING_CODE;
                                                    this.toastr.success('Booking successful', 'Success');
                                                    let qrText = "{'Booking_Code':'" + this.BOOKING_CODE + "'}";
                                                    this.clearSessionId();
                                                    this.generateQRWithLogo(
                                                        qrText,
                                                        'assets/logo.png'
                                                    ).then(finalQr => {
                                                        this.qrCodeDataURL = finalQr;
                                                        this.loadBookingFlag = false;
                                                        this.ticketData = {
                                                            qrCodeDataURL: this.qrCodeDataURL,
                                                            TERMS_CONDITIONS: this.TERMS_CONDITIONS,
                                                            PLAN_ID: response.data.PLAN_ID || null,
                                                            PLAN_NAME: response.data.PLAN_ID != undefined && response.data.PLAN_ID != '' ? response.data.PLAN_NAME : '',
                                                            EVENT_AGE_GROUP: response.data.AGE_GROUP,
                                                            CITY_NAME: response.data.VENUE_CITY_NAME,
                                                            mobileno: this.memberId ? this.addional?.MOBILE ? this.addional.MOBILE : localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                            mobileno1: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                            email: this.memberId ? this.addional?.EMAIL ? this.addional.EMAIL : localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
                                                            ADDITIONAL_EMAIL_ID: this.addional.EMAIL,
                                                            ADDITIONAL_USER_NAME: this.addional.NAME,
                                                            ADDITIONAL_MOBILE_NO: this.addional.MOBILE,
                                                            eventTitle: response.data.EVENT_NAME,
                                                            eventImage: response.data.EVENT_IMAGE,
                                                            eventDate: this.formatToDDMMYYYY(response.data.SHOW_DATE),
                                                            eventTime: response.data.SHOW_TIME,
                                                            eventVenue: response.data.VENUE_NAME,
                                                            customerName: response.data.USER_NAME,
                                                            ticketCount: response.data.NUMBERS_OF_SEATS,
                                                            seatInfo: JSON.parse(response.data.BOOKING_DATA),
                                                            hostingType: response.data.HOSTING_TYPE,
                                                            bookingId: this.BOOKING_CODE,
                                                            finalAmount: Number(response.data.finalAmount) || 0,
                                                            totalPrice: Number(response.data.totalPrice) || 0,
                                                            payMode: 'O',
                                                            taxFee: response.data.totalTaxPrice,
                                                            bookingFee: response.data.TOTAL_BOOKING_FEE,
                                                            // discount: this.paymentdata?.discount || this.paymentdata?.membertotalDiscount || 0,
                                                            discount: response.data.DISCOUNT_AMOUNT || 0,
                                                            reference: TRANSACTION_ID,
                                                            // convenienceFee: this.paymentdata?.totalBookingFee + this.paymentdata?.totalTaxPrice,
                                                            convenienceFee: Number(response.data.TOTAL_BOOKING_FEE) + Number(response.data.totalTaxPrice),
                                                            // coupandiscount: Number(this.paymentdata?.discount) || 0,
                                                            coupandiscount: Number(response.data.COUPON_DETAILS.COUPON_DISCOUNT) || 0,
                                                            memberdiscount: Number(this.paymentdata?.membertotalDiscount) || 0,
                                                            IS_COUPON_USED: response.data.IS_COUPON_USED,
                                                            IS_PLAN_USED: response.data.IS_PLAN_USED,
                                                            MAIN_EVENT_NAME: response.data.MAIN_EVENT_NAME || '',

                                                        }

                                                        this.activeStep = 5;
                                                        setTimeout(() => {
                                                            this.changeDetectorRef.detectChanges();
                                                        }, 500)
                                                    })
                                                        .catch((err: any) => {

                                                            this.qrCodeDataURL = '';
                                                            this.loadBookingFlag = false;
                                                            this.activeStep = 5;
                                                        });
                                                    setTimeout(() => {
                                                        this.changeDetectorRef.detectChanges();
                                                    }, 500)
                                                } else {
                                                    // var obj = {
                                                    //     "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                                                    //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    //     "LOG_TYPE": "INFO",
                                                    //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                    //     "LOG_TEXT": "Booking Data send",
                                                    //     "USER_DATA": JSON.stringify(payload)
                                                    // }

                                                    // this.apiService.actionLogsAdd(obj).subscribe({
                                                    //     next: (data: any) => {
                                                    //     }
                                                    // });
                                                    this.apiService.sendBookingData(payload).subscribe({
                                                        next: (response: any) => {
                                                            this.clearSessionId();
                                                            var obj = {
                                                                "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                                "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                                "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                                "LOG_TYPE": "INFO",
                                                                "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                                "LOG_TEXT": "Booking Data send",
                                                                "USER_DATA": JSON.stringify({
                                                                    'request': payload,
                                                                    'response': response
                                                                })
                                                            }

                                                            this.apiService.actionLogsAdd(obj).subscribe({
                                                                next: (data: any) => {
                                                                }
                                                            });
                                                            if (response?.code == '200' || response?.code == '409') {
                                                                this.clearSessionId();
                                                                this.toastr.success('Booking successful', 'Success');
                                                                // this.QR_CODE = response.QR_CODE
                                                                this.BOOKING_CODE = response.BOOKING_CODE

                                                                // this.BOOKING_PDF = response.BOOKING_PDF
                                                                let qrText = "{'Booking_Code':'" + this.BOOKING_CODE + "'}";

                                                                this.generateQRWithLogo(
                                                                    qrText,
                                                                    'assets/logo.png'
                                                                ).then(finalQr => {
                                                                    this.qrCodeDataURL = finalQr;
                                                                    this.loadBookingFlag = false;
                                                                    this.ticketData = {
                                                                        qrCodeDataURL: this.qrCodeDataURL,
                                                                        TERMS_CONDITIONS: this.TERMS_CONDITIONS,
                                                                        PLAN_ID: response.data.PLAN_ID || null,
                                                                        PLAN_NAME: response.data.PLAN_ID != undefined && response.data.PLAN_ID != '' ? response.data.PLAN_NAME : '',
                                                                        EVENT_AGE_GROUP: response.data.AGE_GROUP,
                                                                        CITY_NAME: response.data.VENUE_CITY_NAME,
                                                                        mobileno: this.memberId ? this.addional?.MOBILE ? this.addional.MOBILE : localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                                        mobileno1: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                                        email: this.memberId ? this.addional?.EMAIL ? this.addional.EMAIL : localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
                                                                        ADDITIONAL_EMAIL_ID: this.addional.EMAIL,
                                                                        ADDITIONAL_USER_NAME: this.addional.NAME,
                                                                        ADDITIONAL_MOBILE_NO: this.addional.MOBILE,
                                                                        eventTitle: response.data.EVENT_NAME,
                                                                        eventImage: response.data.EVENT_IMAGE,
                                                                        eventDate: this.formatToDDMMYYYY(response.data.SHOW_DATE),
                                                                        eventTime: response.data.SHOW_TIME,
                                                                        eventVenue: response.data.VENUE_NAME,
                                                                        customerName: response.data.USER_NAME,
                                                                        ticketCount: response.data.NUMBERS_OF_SEATS,
                                                                        seatInfo: JSON.parse(response.data.BOOKING_DATA),
                                                                        hostingType: response.data.HOSTING_TYPE,
                                                                        bookingId: this.BOOKING_CODE,
                                                                        payMode: response.data.PAYMENT_METHOD || 'O',
                                                                        taxFee: response.data.totalTaxPrice,
                                                                        bookingFee: response.data.TOTAL_BOOKING_FEE,
                                                                        discount: response.data.DISCOUNT_AMOUNT || response.data.DISCOUNT_VALUE || 0,
                                                                        reference: TRANSACTION_ID,
                                                                        finalAmount: response.data.finalAmount || 0,
                                                                        totalPrice: response.data.totalPrice || 0,
                                                                        // convenienceFee: this.paymentdata?.totalBookingFee + this.paymentdata?.totalTaxPrice,
                                                                        convenienceFee: Number(response.data.TOTAL_BOOKING_FEE) + Number(response.data.totalTaxPrice),
                                                                        // coupandiscount: Number(this.paymentdata?.discount) || 0,
                                                                        coupandiscount: Number(response.data.COUPON_DETAILS.COUPON_DISCOUNT) || 0,
                                                                        memberdiscount: Number(this.paymentdata?.membertotalDiscount) || 0,
                                                                        IS_COUPON_USED: response.data.IS_COUPON_USED,
                                                                        IS_PLAN_USED: response.data.IS_PLAN_USED,
                                                                        MAIN_EVENT_NAME: response.data.MAIN_EVENT_NAME || '',

                                                                    }

                                                                    this.activeStep = 5;
                                                                    setTimeout(() => {
                                                                        this.changeDetectorRef.detectChanges();
                                                                    }, 500);
                                                                    this.clearSessionId();
                                                                })
                                                                    .catch((err: any) => {

                                                                        this.qrCodeDataURL = '';
                                                                        this.loadBookingFlag = false;
                                                                        this.activeStep = 5;
                                                                    });
                                                                setTimeout(() => {
                                                                    this.changeDetectorRef.detectChanges();
                                                                }, 500)



                                                            } else if (response?.code == '400') {
                                                                this.toastr.error(
                                                                    'If money was debited, it will be refunded in 5–7 days.',
                                                                    'Failed To Book Ticket',
                                                                    {
                                                                        timeOut: 5000, // auto-hide in 5s
                                                                        closeButton: true,
                                                                        progressBar: true,
                                                                    }
                                                                );
                                                                this.clearSessionId();
                                                                setTimeout(() => {
                                                                    this.router.navigate(['/home']).then(() =>
                                                                        window.location.reload()
                                                                    );
                                                                }, 2000);
                                                            } else {
                                                                this.loadBookingFlag = false;
                                                                this.toastr.error('Booking failed', 'Error');
                                                            }
                                                        },
                                                        error: (err) => {
                                                            this.loadBookingFlag = false;
                                                            this.toastr.error('Error sending booking data.', 'Error');
                                                            var obj = {
                                                                "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                                "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                                "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                                "LOG_TYPE": "INFO",
                                                                "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                                "LOG_TEXT": "Booking Data",
                                                                "USER_DATA": JSON.stringify({
                                                                    'request': payload,
                                                                    'response': err
                                                                })
                                                            }


                                                            this.apiService.actionLogsAdd(obj).subscribe({
                                                                next: (data: any) => {
                                                                }
                                                            });
                                                        },
                                                    });
                                                }

                                            } else if (response?.code == '400') {
                                                this.toastr.error(
                                                    'If money was debited, it will be refunded in 5–7 days.',
                                                    'Failed To Book Ticket',
                                                    {
                                                        timeOut: 5000, // auto-hide in 5s
                                                        closeButton: true,
                                                        progressBar: true,
                                                    }
                                                );
                                                this.clearSessionId();
                                                setTimeout(() => {
                                                    this.router.navigate(['/home']).then(() =>
                                                        window.location.reload()
                                                    );
                                                }, 2000);
                                            }
                                            else {
                                                this.toastr.error('Something failed', 'Error');
                                                this.loadBookingFlag = false;
                                            }
                                        },
                                        error: (err) => {
                                            var obj = {
                                                "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                "LOG_TYPE": "INFO",
                                                "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                "LOG_TEXT": "Payment Entry Response",
                                                "USER_DATA": JSON.stringify({
                                                    'request': body,
                                                    'response': err
                                                })
                                            }

                                            this.apiService.actionLogsAdd(obj).subscribe({
                                                next: (data: any) => {
                                                }
                                            });
                                            this.toastr.error('Error sending booking data.', 'Error');
                                            this.loadBookingFlag = false;
                                        },
                                    });
                                }, 5000);
                            },
                            modal: {
                                ondismiss: (res: any) => {
                                    if (this.isFailureProcessing) {
                                        this.loadBookingFlag = false;
                                        return;
                                    }
                                    this.loadBookingFlag = true;
                                    // setTimeout(() => {
                                    // window.location.reload();
                                    // }, 2000);

                                    // );
                                    const body = {
                                        USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                                        PAYMENT_FOR: 'O',
                                        PAYMENT_MODE: 'O',
                                        PAYMENT_TYPE: 'O',
                                        TRANSACTION_DATE: this.datepipe.transform(new Date(), 'yyyy-MM-dd'),
                                        EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                                        RAZ_ORDER_ID: responseeeeeee.RAZ_ORDER_ID,
                                        TRANSACTION_STATUS: 'Cancel',
                                        TRANSACTION_ID: 0,
                                        TRANSACTION_AMOUNT: this.paymentdata?.finalAmount,
                                        PAYLOAD: options2,
                                        RESPONSE_DATA: res == 'timeout' ? "Payment session timed out" : 'Transaction cancelled by user',
                                        RESPONSE_CODE: '',
                                        MERCHENT_ID: this.RAZOR_PAY_KEY,
                                        RESPONSE_MESSAGE: res == 'timeout' ? "Payment session timed out" : 'Transaction cancelled by user',
                                        CLIENT_ID: 1,
                                        SHOW_TIME: this.toMySQLTime(this.selectedTime),
                                        SHOW_DATE: this.formatToDDMMYYYY111(this.selectedDate),
                                        VENUE_NAME: this.selectedVenue.name,
                                        VENUE_CITY: this.selectedVenue.CITY_NAME,
                                        EVENT_NAME: this.eventname,
                                        MEMBERSHIP_PURCHASE: 0,
                                        EVENT_SCHEDULE_ID: this.EVENT_SCHEDULE_ID,
                                        EVENT_ID: this.eventID,
                                        TEMP_UNIQUE_ID: TEMP_UNIQUE_ID,
                                        SESSION_ID: this.SESSION_ID,
                                        BOOKING_DETAILS: bookingPayload,
                                        SEATIDS: this.selectedSeatsIDs.toString(),
                                        HOSTING_TYPE: this.Hoisting_Type
                                    };
                                    // var obj = {
                                    //     "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                    //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                    //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                    //     "LOG_TYPE": "INFO",
                                    //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                    //     "LOG_TEXT": "Payment Entry",
                                    //     "USER_DATA": JSON.stringify(body)
                                    // }

                                    // this.apiService.actionLogsAdd(obj).subscribe({
                                    //     next: (data: any) => {
                                    //     }
                                    // });
                                    setTimeout(() => {
                                        this.apiService.addPaymentTransactions(body).subscribe({
                                            next: (response: any) => {
                                                var obj = {
                                                    "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                    "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "LOG_TYPE": "INFO",
                                                    "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                    "LOG_TEXT": "Payment Entry Response",
                                                    "USER_DATA": JSON.stringify({
                                                        'request': body,
                                                        'response': response
                                                    })
                                                }

                                                this.apiService.actionLogsAdd(obj).subscribe({
                                                    next: (data: any) => {
                                                    }
                                                });

                                                if (response?.code == '200' || response?.code == '201') {
                                                    this.removeCouponDATAwithoutcalulation();

                                                    this.seatReleaseWithoutJson();

                                                    // if (response?.code == '201') {
                                                    //     this.BOOKING_CODE = response.BOOKING_CODE;
                                                    //     this.toastr.success('Booking successful', 'Success');
                                                    //     this.clearSessionId();
                                                    //     let qrText = "{'Booking_Code':'" + this.BOOKING_CODE + "'}";
                                                    //     QRCode.toDataURL(qrText)
                                                    //         .then((url: string) => {
                                                    //             this.qrCodeDataURL = url;
                                                    //             this.loadBookingFlag = false;
                                                    //             this.ticketData = {
                                                    //                 qrCodeDataURL: this.qrCodeDataURL,
                                                    //                 TERMS_CONDITIONS: this.TERMS_CONDITIONS,
                                                    //                 PLAN_ID: this.selectedmembership?.ID || null,
                                                    //                 EVENT_AGE_GROUP: this.EVENT_AGE_GROUP,
                                                    //                 CITY_NAME: this.selectedVenue.CITY_NAME,
                                                    //                 mobileno: this.memberId ? this.addional?.MOBILE ? this.addional.MOBILE : localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                    //                 email: this.memberId ? this.addional?.EMAIL ? this.addional.EMAIL : localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
                                                    //                 eventTitle: this.eventname,
                                                    //                 eventImage: this.eventImage,
                                                    //                 eventDate: this.formatToDDMMYYYY(this.selectedDate),
                                                    //                 eventTime: this.selectedTime,
                                                    //                 eventVenue: this.selectedVenue.name,
                                                    //                 customerName: this.memberId ? localStorage.getItem('NAME') : this.user.NAME,
                                                    //                 ADDITIONAL_USER_NAME: this.addional?.NAME,
                                                    //                 ticketCount: totalSeats,
                                                    //                 seatInfo: bookingPayload,
                                                    //                 hostingType: this.Hoisting_Type,
                                                    //                 bookingId: this.BOOKING_CODE,
                                                    //                 finalAmount: Number(this.paymentdata?.finalAmount) || 0,
                                                    //                 totalPrice: Number(this.paymentdata?.totalPrice) || 0,
                                                    //                 // convenienceFee: this.paymentdata?.totalBookingFee + this.paymentdata?.totalTaxPrice,
                                                    //                 convenienceFee: Number(this.paymentdata?.totalBookingFee) + Number(this.paymentdata?.totalTaxPrice),
                                                    //                 coupandiscount: Number(this.paymentdata?.discount) || 0,
                                                    //                 memberdiscount: Number(this.paymentdata?.membertotalDiscount) || 0,

                                                    //             }

                                                    //             this.activeStep = 5;
                                                    //             setTimeout(() => {
                                                    //                 this.changeDetectorRef.detectChanges();
                                                    //             }, 500)
                                                    //         })
                                                    //         .catch((err: any) => {

                                                    //             this.qrCodeDataURL = '';
                                                    //             this.loadBookingFlag = false;
                                                    //             this.activeStep = 5;
                                                    //         });
                                                    //     setTimeout(() => {
                                                    //         this.changeDetectorRef.detectChanges();
                                                    //     }, 500)
                                                    // } else {

                                                    if (res == 'timeout')
                                                        this.toastr.error('Payment session timed out', 'Timeout', {
                                                            timeOut: 5000, // auto-hide in 5s
                                                            closeButton: true,
                                                            progressBar: true,
                                                        });
                                                    else
                                                        this.toastr.error('Payment was not completed or cancelled by user.', 'Payment Cancelled', {
                                                            timeOut: 5000, // auto-hide in 5s
                                                            closeButton: true,
                                                            progressBar: true,
                                                        });
                                                    this.clearSessionId();
                                                    setTimeout(() => {
                                                        this.router.navigate(['/home']).then(() =>
                                                            window.location.reload()
                                                        );
                                                    }, 2000);
                                                    // }
                                                    // this.updateSeatLayoutWithBookingStatus();
                                                }
                                            },
                                            error: (err) => {
                                                var obj = {
                                                    "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                    "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "LOG_TYPE": "INFO",
                                                    "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                    "LOG_TEXT": "Payment Entry Response",
                                                    "USER_DATA": JSON.stringify({
                                                        'request': body,
                                                        'response': err
                                                    })
                                                }

                                                this.apiService.actionLogsAdd(obj).subscribe({
                                                    next: (data: any) => {
                                                    }
                                                });
                                                this.toastr.error('Error sending booking data.', 'Error');
                                                this.loadBookingFlag = false;
                                            }
                                        });
                                    }, 5000);
                                }
                            },

                            theme: {
                                color: '#3399cc',
                            },
                        };

                        const razorpay = new Razorpay(options2);

                        // Add payment failed handler
                        razorpay.on('payment.failed', (response: any) => {
                            // const existing = document.querySelector('.razorpay-container') as HTMLElement;
                            // if (existing) existing.style.display = 'none';
                            // console.log('Payment failed:', response);
                            if (this.isFailureProcessing) {
                                return;
                            }
                            this.isFailureProcessing = true;
                            this.loadBookingFlag = true;
                            const reason = (response?.error?.reason || '').toString().toLowerCase();
                            const description = (response?.error?.description || '').toString().toLowerCase();
                            const source = (response?.error?.source || '').toString().toLowerCase();
                            const step = (response?.error?.step || '').toString().toLowerCase();
                            const isRetryableFailure =
                                description.includes('pin') ||
                                description.includes('otp') ||
                                description.includes('password') ||
                                description.includes('incorrect') ||
                                step.includes('otp') ||
                                step.includes('authentication');
                            const isBankDecline =
                                source.includes('bank') ||
                                description.includes('declined') ||
                                description.includes('bank');
                            if (isRetryableFailure) {
                                this.toastr.error('Payment failed. Please retry.', 'Payment Failed', {
                                    timeOut: 5000,
                                    closeButton: true,
                                    progressBar: true,
                                });
                                this.isFailureProcessing = false;
                                this.loadBookingFlag = false;
                                return;
                            }
                            if (isBankDecline) {
                                this.toastr.error(
                                    'Your bank declined the payment. Please try another payment method or contact your bank.',
                                    'Payment Failed',
                                    {
                                        timeOut: 5000,
                                        closeButton: true,
                                        progressBar: true,
                                    }
                                );
                                this.isFailureProcessing = false;
                                this.loadBookingFlag = false;
                                return;
                            }

                            const body = {
                                USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                                PAYMENT_FOR: 'O',
                                PAYMENT_MODE: 'O',
                                PAYMENT_TYPE: 'O',
                                TRANSACTION_DATE: this.datepipe.transform(new Date(), 'yyyy-MM-dd'),
                                EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                                RAZ_ORDER_ID: responseeeeeee.RAZ_ORDER_ID,
                                TRANSACTION_STATUS: 'Failed',
                                TRANSACTION_ID: response.error.metadata.payment_id,
                                TRANSACTION_AMOUNT: this.paymentdata?.finalAmount,
                                PAYLOAD: options2,
                                RESPONSE_DATA: response,
                                RESPONSE_CODE: response.error.code,
                                MERCHENT_ID: this.RAZOR_PAY_KEY,
                                RESPONSE_MESSAGE: 'Transaction Failed',
                                CLIENT_ID: 1,
                                SHOW_TIME: this.toMySQLTime(this.selectedTime),
                                SHOW_DATE: this.formatToDDMMYYYY111(this.selectedDate),
                                VENUE_NAME: this.selectedVenue.name,
                                VENUE_CITY: this.selectedVenue.CITY_NAME,
                                EVENT_NAME: this.eventname,
                                MEMBERSHIP_PURCHASE: 0,
                                EVENT_SCHEDULE_ID: this.EVENT_SCHEDULE_ID,
                                EVENT_ID: this.eventID,
                                TEMP_UNIQUE_ID: TEMP_UNIQUE_ID
                            };
                            var obj = {
                                "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                "LOG_TYPE": "INFO",
                                "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                "LOG_TEXT": "Failed Response from Razorpay",
                                "USER_DATA": JSON.stringify(response)
                            }

                            this.apiService.actionLogsAdd(obj).subscribe({
                                next: (data: any) => {
                                }
                            });
                            this.apiService.addPaymentTransactions(body).subscribe({
                                next: (responseTx: any) => {
                                    var objTx = {
                                        "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                        "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        "LOG_TYPE": "INFO",
                                        "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                        "LOG_TEXT": "Payment Entry Response",
                                        "USER_DATA": JSON.stringify(responseTx)
                                    }

                                    this.apiService.actionLogsAdd(objTx).subscribe({
                                        next: (data: any) => {
                                        }
                                    });
                                    this.removeCouponDATAwithoutcalulation();
                                    this.seatReleaseWithoutJson();
                                    this.toastr.error(
                                        'The transaction could not be completed. Please try again or use a different payment method.',
                                        'Payment Failed',
                                        {
                                            timeOut: 5000,
                                            closeButton: true,
                                            progressBar: true,
                                        }
                                    );
                                    this.clearSessionId();
                                    setTimeout(() => {
                                        this.router.navigate(['/home']).then(() =>
                                            window.location.reload()
                                        );
                                    }, 2000);
                                },
                                error: () => {
                                    this.removeCouponDATAwithoutcalulation();
                                    this.seatReleaseWithoutJson();
                                    this.toastr.error(
                                        'The transaction could not be completed. Please try again or use a different payment method.',
                                        'Payment Failed',
                                        {
                                            timeOut: 5000,
                                            closeButton: true,
                                            progressBar: true,
                                        }
                                    );
                                    this.clearSessionId();
                                    setTimeout(() => {
                                        this.router.navigate(['/home']).then(() =>
                                            window.location.reload()
                                        );
                                    }, 2000);
                                }
                            }).add(() => {
                                this.isFailureProcessing = false;
                                this.loadBookingFlag = false;
                            });
                            // this.apiService.addPaymentTransactions(body).subscribe({
                            //     next: (response: any) => {
                            //         var obj = {
                            //             "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                            //             "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                            //             "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                            //             "LOG_TYPE": "INFO",
                            //             "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                            //             "LOG_TEXT": "Payment Entry Response",
                            //             "USER_DATA": JSON.stringify(response)
                            //         }

                            //         this.apiService.actionLogsAdd(obj).subscribe({
                            //             next: (data: any) => {
                            //             }
                            //         });
                            //         this.loadBookingFlag = false;
                            //         this.toastr.error(
                            //             // 'If money was debited, it will be refunded in 5–7 days.',
                            //             'The transaction could not be completed. Please try again or use a different payment method.',
                            //             'Payment Failed',
                            //             {
                            //                 timeOut: 5000, // auto-hide in 5s
                            //                 closeButton: true,
                            //                 progressBar: true,
                            //             }
                            //         );

                            //         if (response?.code == '200') {
                            //             // setTimeout(() => {
                            //             //     this.router.navigate(['/home']).then(() =>
                            //             //         window.location.reload()
                            //             //     );
                            //             // }, 2000);
                            //             // this.updateSeatLayoutWithBookingStatus();
                            //             this.isFailureProcessing = false;
                            //         }
                            //     }
                            // });

                        });

                        // Open Razorpay modal
                        razorpay.open();
                    } else {
                        const body = {
                            USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                            PAYMENT_FOR: 'O',
                            PAYMENT_MODE: '',
                            PAYMENT_TYPE: '',
                            TRANSACTION_DATE: this.datepipe.transform(new Date(), 'yyyy-MM-dd'),
                            TRANSACTION_ID: 0,
                            TRANSACTION_STATUS: 'Success',
                            TRANSACTION_AMOUNT: this.paymentdata?.finalAmount,
                            PAYLOAD: '',
                            RESPONSE_DATA: '',
                            RESPONSE_CODE: '',
                            MERCHENT_ID: '',
                            RESPONSE_MESSAGE: '',
                            CLIENT_ID: 1,
                            SHOW_TIME: this.toMySQLTime(this.selectedTime),
                            SHOW_DATE: this.formatToDDMMYYYY111(this.selectedDate),
                            VENUE_NAME: this.selectedVenue.name,
                            VENUE_CITY: this.selectedVenue.CITY_NAME,
                            EVENT_NAME: this.eventname,
                            RAZ_ORDER_ID: responseeeeeee.RAZ_ORDER_ID,
                            SESSION_ID: this.SESSION_ID,
                            EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                            MEMBERSHIP_PURCHASE: 0,
                            EVENT_SCHEDULE_ID: this.EVENT_SCHEDULE_ID,
                            EVENT_ID: this.eventID,
                            TEMP_UNIQUE_ID: TEMP_UNIQUE_ID,
                            BOOKING_DETAILS: bookingPayload,
                            SEATIDS: this.selectedSeatsIDs.toString(),
                            HOSTING_TYPE: this.Hoisting_Type
                        };

                        // var obj = {
                        //     "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                        //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        //     "LOG_TYPE": "INFO",
                        //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                        //     "LOG_TEXT": "Payment Entry",
                        //     "USER_DATA": JSON.stringify(body)
                        // }

                        // this.apiService.actionLogsAdd(obj).subscribe({
                        //     next: (data: any) => {
                        //     }
                        // });
                        setTimeout(() => {
                            this.apiService.addPaymentTransactions(body).subscribe({
                                next: (response7: any) => {
                                    var obj = {
                                        "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                        "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        "LOG_TYPE": "INFO",
                                        "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                        "LOG_TEXT": "Payment Entry Response",
                                        "USER_DATA": JSON.stringify({
                                            'request': body,
                                            'response': response7
                                        })
                                    }

                                    this.apiService.actionLogsAdd(obj).subscribe({
                                        next: (data: any) => {
                                        }
                                    });
                                    if (response7?.code == '200' || response7?.code == '201') {


                                        // let bookings = bookingPayload;
                                        const HOSTING_TYPE = this.Hoisting_Type;
                                        // const VENUE_NAME = this.selectedVenue.name
                                        // const VENUE_ID = this.selectedVenue.id
                                        // const VENUE_SHORT_CODE = this.selectedVenue.venueShortCode
                                        // const EVENT_NAME = this.eventname
                                        // const EVENT_ID = this.eventID
                                        // const EVENT_SHORT_CODE = this.eventShortCode
                                        // const EVENT_SCHEDULE_ID = this.EVENT_SCHEDULE_ID
                                        const TRANSACTION_ID = 0;
                                        // const SHOW_TIME = this.toMySQLTime(this.selectedTime);
                                        // const SHOW_DATE = this.formatToDDMMYYYY(this.selectedDate)
                                        // const deviceId2 = localStorage.getItem('deviceId');

                                        const payload = {
                                            // EVENT_IMAGE: this.eventImage,
                                            // seatIds: this.selectedSeatsIndex,
                                            // SEAT_IDS: this.selectedSeatsIDs.toString(),
                                            // userId: deviceId2,
                                            // BOOKING_CART_ID: BOOKING_CART_ID,
                                            // AGE_GROUP: this.EVENT_AGE_GROUP,
                                            // CGST: this.paymentdata?.CGST,
                                            // CGSTPrice: this.paymentdata?.CGSTPrice,
                                            // SGST: this.paymentdata?.SGST,
                                            // SGSTPrice: this.paymentdata?.SGSTPrice,
                                            // IGST: this.paymentdata?.IGST,
                                            // IGSTPrice: this.paymentdata?.IGSTPrice, 
                                            // totalPrice: this.paymentdata?.totalPrice,
                                            // finalAmount: this.paymentdata?.finalAmount,
                                            // totalTaxPrice: this.paymentdata?.totalTaxPrice,
                                            // TOTAL_BOOKING_FEE: this.paymentdata?.totalBookingFee,
                                            // PAYMENT_METHOD: '',
                                            // PAYMENT_PLATFORM: 'Website',
                                            // USER_TYPE: 'C', 
                                            razOrderID: responseeeeeee.RAZ_ORDER_ID,
                                            // bookings,
                                            // USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                                            // USER_MOBILE: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                            // USER_EMAIL: this.memberId ? localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
                                            // USER_NAME: this.memberId ? localStorage.getItem('NAME') : this.user.NAME,
                                            ADDITIONAL_EMAIL_ID: this.addional.EMAIL,
                                            ADDITIONAL_USER_NAME: this.addional.NAME,
                                            ADDITIONAL_MOBILE_NO: this.addional.MOBILE,
                                            // BENEFIT_APPLY: this.BENEFIT_APPLY,
                                            // discountedTickets: this.paymentdata?.discountedTickets,
                                            // reservedCountByType: this.paymentdata?.reservedCountByType,
                                            // VENUE_NAME, VENUE_SHORT_CODE,  
                                            // IS_MEMBER: localStorage.getItem('IS_MEMBER') == "M" ? true : false,
                                            // IS_PLAN_USED: !!this.selectedmembership?.ID,
                                            // IS_COUPON_USED: this.coupanapplies,
                                            // COUPON_DETAILS: this.paymentdata?.coupon_details,
                                            // IS_RESERVED_TICKETS: this.selectedmembership?.IS_RESERVED_TICKETS,
                                            // PLAN_ID: this.selectedmembership?.ID || null,
                                            // PLAN_NAME: this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != '' ? this.selectedmembership?.NAME : '',
                                            // TOTAL_DISCOUNT_RECIVED: this.paymentdata?.membertotalDiscount, 
                                            // BOOKING_DATE_START: this.BOOKING_DATE_START,
                                            // BOOKING_DATE_END: this.BOOKING_DATE_END,
                                            // CHECK_DATE_START: this.CHECK_DATE_START,
                                            // EARLY_ACCESS_DATE: this.EARLY_ACCESS_DATE ? this.datepipe.transform(this.EARLY_ACCESS_DATE, 'yyyy-MM-dd HH:mm:ss') : null,
                                            // USER_RESERVED_TICKET_COUNT: this.USER_RESERVED_TICKET_COUNT,
                                            // EVENT_NAME, EVENT_SCHEDULE_ID, 
                                            // VENUE_ID, EVENT_ID, EVENT_SHORT_CODE, SHOW_TIME, SHOW_DATE,
                                            // TICKET_TYPE: this.selectedmembership?.ID ? "M" : "", 
                                            // DISCOUNT_VALUE: this.selectedmembership?.DISCOUNT_VALUE || 0,
                                            // NAME: this.selectedmembership?.NAME || null,
                                            // VENUE_CITY_NAME: this.selectedVenue.CITY_NAME,
                                            EXTRA_INFORMATION_DATA: this.EXTRA_INFORMATION_DATA ? JSON.stringify(this.EXTRA_INFORMATION_DATA) : '',
                                            TEMP_HOLD_ID: this.TEMP_HOLD_ID,
                                            SESSION_ID: this.SESSION_ID,
                                            EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                                            TEMP_UNIQUE_ID: TEMP_UNIQUE_ID,
                                            HOSTING_TYPE,
                                            RESERVE_TICKET_NOS: this.paymentdata?.reservedTickets,
                                            TRANSACTION_ID,
                                            RAZ_SIGNATURE: '',
                                            DISCOUNT_TYPE: this.selectedmembership?.DISCOUNT_TYPE || null,
                                            BOOKING_FEE: this.paymentdata?.bookingFeeRate,
                                            BOOKING_FEE_TYPE: this.paymentdata?.bookingFeeType,
                                            TERMS_CONDITIONS: this.TERMS_CONDITIONS,
                                        };
                                        // var obj = {
                                        //     "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                                        //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        //     "LOG_TYPE": "INFO",
                                        //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                        //     "LOG_TEXT": "Booking Data send",
                                        //     "USER_DATA": JSON.stringify(payload)
                                        // }

                                        // this.apiService.actionLogsAdd(obj).subscribe({
                                        //     next: (data: any) => {
                                        //     }
                                        // });

                                        this.apiService.sendBookingData(payload).subscribe({
                                            next: (response5: any) => {
                                                this.clearSessionId();
                                                var obj = {
                                                    "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                    "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "LOG_TYPE": "INFO",
                                                    "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                    "LOG_TEXT": "Booking Data send",
                                                    "USER_DATA": JSON.stringify({
                                                        'request': payload,
                                                        'response': response5
                                                    })
                                                }

                                                this.apiService.actionLogsAdd(obj).subscribe({
                                                    next: (data: any) => {
                                                    }
                                                });
                                                if (response5?.code == '200' || response5?.code == '409') {
                                                    this.clearSessionId();
                                                    this.toastr.success('Booking successfull', 'Success');
                                                    this.clearSessionId();
                                                    this.BOOKING_CODE = response5.BOOKING_CODE;
                                                    let qrText = "{'Booking_Code':'" + this.BOOKING_CODE + "'}";
                                                    this.generateQRWithLogo(
                                                        qrText,
                                                        'assets/logo.png'
                                                    ).then(finalQr => {
                                                        this.qrCodeDataURL = finalQr;


                                                        this.loadBookingFlag = false;
                                                        this.ticketData = {
                                                            qrCodeDataURL: this.qrCodeDataURL,
                                                            TERMS_CONDITIONS: this.TERMS_CONDITIONS,
                                                            PLAN_ID: response5.data.PLAN_ID || null,
                                                            PLAN_NAME: response5.data.PLAN_ID != undefined && response5.data.PLAN_ID != '' ? response5.data.PLAN_NAME : '',
                                                            EVENT_AGE_GROUP: response5.data.AGE_GROUP,
                                                            CITY_NAME: response5.data.VENUE_CITY_NAME,
                                                            mobileno: this.memberId ? this.addional?.MOBILE ? this.addional.MOBILE : localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                            mobileno1: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                            email: this.memberId ? this.addional?.EMAIL ? this.addional.EMAIL : localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
                                                            ADDITIONAL_EMAIL_ID: this.addional.EMAIL,
                                                            ADDITIONAL_USER_NAME: this.addional.NAME,
                                                            ADDITIONAL_MOBILE_NO: this.addional.MOBILE,
                                                            eventTitle: response5.data.EVENT_NAME,
                                                            eventImage: response5.data.EVENT_IMAGE,
                                                            eventDate: this.formatToDDMMYYYY(response5.data.SHOW_DATE),
                                                            eventTime: response5.data.SHOW_TIME,
                                                            eventVenue: response5.data.VENUE_NAME,
                                                            customerName: response5.data.USER_NAME,
                                                            ticketCount: response5.data.NUMBERS_OF_SEATS,
                                                            seatInfo: JSON.parse(response5.data.BOOKING_DATA),
                                                            hostingType: response5.data.HOSTING_TYPE,
                                                            bookingId: this.BOOKING_CODE,
                                                            payMode: response5.data.PAYMENT_METHOD || 'O',
                                                            taxFee: response5.data.totalTaxPrice,
                                                            bookingFee: response5.data.TOTAL_BOOKING_FEE,
                                                            discount: response5.data.DISCOUNT_AMOUNT || response5.data.DISCOUNT_VALUE || 0,
                                                            reference: 0,
                                                            finalAmount: Number(response5.data.finalAmount) || 0,
                                                            totalPrice: Number(response5.data.totalPrice) || 0,
                                                            // convenienceFee: this.paymentdata?.totalBookingFee + this.paymentdata?.totalTaxPrice,
                                                            convenienceFee: Number(response5.data.TOTAL_BOOKING_FEE) + Number(response5.data.totalTaxPrice),
                                                            // coupandiscount: Number(this.paymentdata?.discount) || 0,
                                                            coupandiscount: Number(response5.data.COUPON_DETAILS.COUPON_DISCOUNT) || 0,
                                                            memberdiscount: Number(this.paymentdata?.membertotalDiscount) || 0,
                                                            IS_COUPON_USED: response5.data.IS_COUPON_USED,
                                                            IS_PLAN_USED: response5.data.IS_PLAN_USED,
                                                            MAIN_EVENT_NAME: response5.data.MAIN_EVENT_NAME || '',

                                                        }
                                                        this.activeStep = 5;
                                                        setTimeout(() => {
                                                            this.changeDetectorRef.detectChanges();
                                                        }, 500);

                                                    })
                                                        .catch((err: any) => {
                                                            this.clearSessionId();
                                                            this.qrCodeDataURL = '';
                                                            this.loadBookingFlag = false;
                                                            this.activeStep = 5;
                                                        });




                                                } else if (response5?.code == '400') {
                                                    this.toastr.error(
                                                        'If money was debited, it will be refunded in 5–7 days.',
                                                        'Failed To Book Ticket',
                                                        {
                                                            timeOut: 5000, // auto-hide in 5s
                                                            closeButton: true,
                                                            progressBar: true,
                                                        }
                                                    );
                                                    this.clearSessionId();
                                                    setTimeout(() => {
                                                        this.router.navigate(['/home']).then(() =>
                                                            window.location.reload()
                                                        );
                                                    }, 2000);
                                                } else {
                                                    this.loadBookingFlag = false;
                                                    this.toastr.error('Booking failed', 'Error');
                                                }
                                            },
                                            error: (err) => {
                                                this.loadBookingFlag = false;
                                                this.toastr.error('Error sending booking data.', 'Error');
                                                var obj = {
                                                    "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                    "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "LOG_TYPE": "INFO",
                                                    "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                    "LOG_TEXT": "Booking Data",
                                                    "USER_DATA": JSON.stringify({
                                                        'request': payload,
                                                        'response': err
                                                    })
                                                }


                                                this.apiService.actionLogsAdd(obj).subscribe({
                                                    next: (data: any) => {
                                                    }
                                                });
                                            },
                                        });




                                    } else if (response7?.code == '400') {
                                        this.toastr.error(
                                            'If money was debited, it will be refunded in 5–7 days.',
                                            'Failed To Book Ticket',
                                            {
                                                timeOut: 5000, // auto-hide in 5s
                                                closeButton: true,
                                                progressBar: true,
                                            }
                                        );
                                        this.clearSessionId();
                                        setTimeout(() => {
                                            this.router.navigate(['/home']).then(() =>
                                                window.location.reload()
                                            );
                                        }, 2000);
                                    } else {
                                        this.toastr.error('Something failed', 'Error');
                                        this.loadBookingFlag = false;
                                    }
                                },
                                error: (err) => {
                                    var obj = {
                                        "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                        "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        "LOG_TYPE": "INFO",
                                        "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                        "LOG_TEXT": "Payment Entry Response",
                                        "USER_DATA": JSON.stringify({
                                            'request': body,
                                            'response': err
                                        })
                                    }

                                    this.apiService.actionLogsAdd(obj).subscribe({
                                        next: (data: any) => {
                                        }
                                    });
                                    this.toastr.error('Error sending booking data.', 'Error');
                                    this.loadBookingFlag = false;
                                }
                            });
                        }, 5000);
                    }

                } else if (responseeeeeee?.code == 405) {
                    this.iscancelled = true;
                    const modal = new bootstrap.Modal(document.getElementById('selectSeatCountModalformodelll')!);
                    modal.show();
                    this.loadBookingFlag = false;
                } else if (responseeeeeee?.code == 400) {
                    this.toastr.error('Something went wrong while booking.', 'Error');
                    sessionStorage.setItem('wrongdata', 'y');
                    this.clearSessionId();
                    this.loadBookingFlag = false;
                    setTimeout(() => {
                        window.location.reload();
                    }, 2000);
                } else {
                    this.loadBookingFlag = false;
                    this.toastr.error('Booking failed', 'Error');
                }
            },
            error: () => {
                this.toastr.error('Error while booking', 'Error');
                this.loadBookingFlag = false;
            },
        });
        // }
    }
    startCountdown() {
        if (this.intervalId) {
            clearInterval(this.intervalId);
            this.intervalId = null;
        }
        this.intervalId = setInterval(() => {
            this.countdown1--;

            if (this.countdown1 == 0) {
                clearInterval(this.intervalId);
                this.router.navigate(['/home'], { replaceUrl: true }); // replace with your actual home route
            }

        }, 1000);
    }

    ngOnDestroy(): void {
        if (this.is_event_heavy || this.IS_QUEUE_ENABLED == true) {
            this.removefromQueue();
        }
        if (this.activeStep > 3 && this.activeStep != 5) {
            this.releasetticket();
            this.removeCouponDATAwithoutcalulation();
            // this.removemembership();
        }
        if (this.selectedmembership.ID != null && this.bookingMeta?.ID)
            this.apiService
                .removeSelectedPlan(
                    this.bookingMeta?.ID, this.userID, this.selectedmembership.ID, localStorage.getItem('deviceId'), this.SESSION_ID
                )
                .subscribe((data) => {
                })

        clearInterval(this.intervalId);

        const modal1 = document.getElementById('selectSeatCountModal');
        const modal2 = document.getElementById('selectSeatCountModalformodelll');
        const modal3 = document.getElementById('offerModallllll');
        const modal4 = document.getElementById('forverifyotp');

        if (modal1) {
            const bootstrapModal1 = bootstrap.Modal.getInstance(modal1) || new bootstrap.Modal(modal1);
            bootstrapModal1.hide();
        }

        if (modal2) {
            const bootstrapModal2 = bootstrap.Modal.getInstance(modal2) || new bootstrap.Modal(modal2);
            bootstrapModal2.hide();
        }
        if (modal3) {
            const bootstrapModal3 = bootstrap.Modal.getInstance(modal3) || new bootstrap.Modal(modal3);
            bootstrapModal3.hide();
        }
        if (modal4) {
            const bootstrapModal4 = bootstrap.Modal.getInstance(modal4) || new bootstrap.Modal(modal4);
            bootstrapModal4.hide();
        }

        this.subs.forEach((s: any) => s.unsubscribe());

        this.closeTugoz();
        clearInterval(this.interval2);
        this.stopTimer();
        // Keep the same session id on browser refresh; clear only on SPA route-leave.
        if (!this.isPageUnloading) {
            this.clearSessionId();
        }
        // clearInterval(this.timer);
    }

    updateSeatLayoutWithBookingStatus(): void {
        for (const selected of this.selectedSeats1) {
            for (const section of this.SCREEN_MASTER.LAYOUT_JSON) {
                for (const row of section.R) {
                    for (const seat of row.ST) {
                        // Match the seat by number, row name, and section name
                        if (seat.N == selected.N && selected.RN == row.RN && selected.SN == section.SN) {
                            // Only update IB to true; don't reset if already true
                            seat.IB = 'B';
                        }
                    }
                }
            }
        }
    }

    proceedToPay1() {
        if (this.applycode.length > 0 && !this.coupanapplies) {
            this.toastr.error('Please apply coupon first', 'Error');
            return
        }
        if (this.checkforadd && !this.addinaldataaded) {
            this.toastr.error('Please add additional details first', 'Error');
            return;
        }

        this.clearTimer()
        this.loadBookingFlag = true;
        this.iscancelled = false;
        const seatGroups = new Map<string, any>();
        const TEMP_UNIQUE_ID = localStorage.getItem('deviceId');
        this.selectedSeats1.forEach(seat => {
            const key = `${seat.SN}_${seat.SP}`;

            const seatEntry = { seat: `${seat.RN}-${seat.N}`, price: Number(seat.SP), booking_fee: Number(this.paymentdata.bookingFeeRate || 0), is_reserved: seat.PR };
            if (!seatGroups.has(key)) {
                seatGroups.set(key, {
                    event: seat.SN,
                    price: Number(seat.SP),
                    booked: 1,
                    seats: [seatEntry],
                });
            } else {
                const group = seatGroups.get(key);
                group.booked += 1;
                group.seats.push(seatEntry);
            }
        });

        this.orderSummary.items = Array.from(seatGroups.values());

        const bookingPayload = this.orderSummary.items.map(
            (item: any) => {
                const totalAmount = item.seats.reduce((sum: number, seat: any) => sum + seat.price, 0);

                return {
                    TICKET_BOOKING_EVENT_ID: this.bookingMeta?.ID,
                    USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                    USER_TYPE: 'C',
                    SEAT_NUMBERS: item.seats,// Array of {seat, price}
                    AMOUNT: totalAmount,
                    BASE_AMOUNT: totalAmount,
                    SECTION_NAME: item.event,
                    EVENT_ID: this.eventID,
                    // NO_OF_TICKETS: item.booked,
                    NO_OF_TICKETS: item.booked,
                    BOOKING_FEE: item.BOOKING_FEE,
                    BOOKING_FEE_TYPE: item.BOOKING_FEE_TYPE
                };
            }
        );

        // console.log(bookingPayload, 'bookingPayload');
        const bookingPayload2 = this.selectedSeats1.map((seat: any) => ({
            TICKET_BOOKING_EVENT_ID: this.bookingMeta?.ID,
            USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
            USER_TYPE: 'C',
            SEAT_NUMBERS: [`${seat.RN}-${seat.N}`],
            SEAT_IDS: seat.id.toString(),
            AMOUNT: Number(seat.SP),
            SECTION_NAME: seat.SN,
            BOOKING_FEE: seat.BF,
            BOOKING_FEE_TYPE: seat.BT,
            EVENT_ID: this.eventID,
            NO_OF_TICKETS: 1,
            SHOW_TIME: this.toMySQLTime(this.selectedTime),
            SHOW_DATE: this.formatToDDMMYYYY111(this.selectedDate),
            VENUE_NAME: this.selectedVenue.name,
            VENUE_CITY: this.selectedVenue.CITY_NAME,
            EVENT_NAME: this.eventname,
            RAZ_ORDER_ID: '',
            SESSION_ID: this.SESSION_ID,
            EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
        }));

        const totalSeats = bookingPayload.reduce((sum: any, item: any) => sum + item.NO_OF_TICKETS, 0);
        const HOSTING_TYPE = this.Hoisting_Type;
        const VENUE_NAME = this.selectedVenue.name
        const VENUE_ID = this.selectedVenue.id
        const VENUE_SHORT_CODE = this.selectedVenue.venueShortCode
        const EVENT_NAME = this.eventname
        const EVENT_ID = this.eventID
        const EVENT_SHORT_CODE = this.eventShortCode
        const EVENT_SCHEDULE_ID = this.EVENT_SCHEDULE_ID
        const TRANSACTION_ID = ''
        const SHOW_TIME = this.toMySQLTime(this.selectedTime);
        const SHOW_DATE = this.formatToDDMMYYYY(this.selectedDate)
        const bodyyyyy = {
            // NO_OF_SEATS: this.selectedSeatCount,
            // SEAT_NUMBERS: this.selectedSeatsIndex.join(','),
            // SEAT_IDS: this.selectedSeatsIDs.toString(),
            IS_PLAN_USED: !!this.selectedmembership?.ID,
            HOSTING_TYPE,
            BENEFIT_APPLY: this.BENEFIT_APPLY,
            TEMP_HOLD_ID: this.TEMP_HOLD_ID,
            "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            BOOKING_DETAILS: '',
            SEATIDS: this.selectedSeatsIDs.toString(),
            // CART_DETAILS: bookingPayload,
            // CART_MASTER: [{
            //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     MEMBER_NAME: this.memberId ? localStorage.getItem('NAME') : this.user.NAME,
            //     MEMBER_MOBILE: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
            //     MEMBER_EMAIL: this.memberId ? localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
            //     "NO_OF_SEATS": totalSeats,
            //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
            //     "BOOKING_STATUS": "C",
            //     "TOTAL_AMOUNT": this.paymentdata.finalAmount,
            //     SHOW_TIME: this.toMySQLTime(this.selectedTime),
            //     SHOW_DATE: this.formatToDDMMYYYY111(this.selectedDate),
            //     VENUE_NAME: this.selectedVenue.name,
            //     VENUE_CITY: this.selectedVenue.CITY_NAME,
            //     EVENT_NAME: this.eventname,
            //     COUPON_CODE: this.paymentdata?.coupon_details ? this.paymentdata?.coupon_details['CODE'] : null,
            //     COUPON_DISCOUNT: this.paymentdata?.coupon_details ? this.paymentdata?.coupon_details['COUPON_DISCOUNT'] : 0,
            //     MEMBERSHIP_DISCOUNT: this.paymentdata?.membertotalDiscount || 0,
            //     MEMBERSHIP_NAME: this.selectedmembership?.NAME || null,
            EXTRA_INFORMATION_DATA: this.EXTRA_INFORMATION_DATA ? JSON.stringify(this.EXTRA_INFORMATION_DATA) : '',

            //     PAYMENT_TRANSACTION_BODY: JSON.stringify({
            //         USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
            //         TEMP_UNIQUE_ID: localStorage.getItem('deviceId'),
            //         PAYMENT_FOR: 'O',
            //         PAYMENT_MODE: 'O',
            //         PAYMENT_TYPE: 'O',
            //         TRANSACTION_DATE: this.datepipe.transform(new Date(), 'yyyy-MM-dd'),
            //         TRANSACTION_ID: 0,
            //         TRANSACTION_STATUS: '',
            //         TRANSACTION_AMOUNT: this.paymentdata?.finalAmount,
            //         PAYLOAD: {
            //             key: this.RAZOR_PAY_KEY,
            //             amount: this.paymentdata?.finalAmount * 100, // Razorpay expects amount in paisa
            //             currency: 'INR',
            //             name: 'Ticket Khidakee',
            //             description: 'Order Payment',
            //             order_id: '',
            //             prefill: {
            //                 contact: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
            //                 email: this.memberId ? localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
            //                 name: this.memberId ? localStorage.getItem('NAME') : this.user.NAME,

            //             },
            //             timeout: 600,
            //         },
            //         RESPONSE_DATA: '',
            //         RESPONSE_CODE: '',
            //         MERCHENT_ID: this.RAZOR_PAY_KEY,
            //         RESPONSE_MESSAGE: '',
            //         CLIENT_ID: 1,
            //         SHOW_TIME: this.toMySQLTime(this.selectedTime),
            //         SHOW_DATE: this.formatToDDMMYYYY111(this.selectedDate),
            //         VENUE_NAME: this.selectedVenue.name,
            //         VENUE_CITY: this.selectedVenue.CITY_NAME,
            //         EVENT_NAME: this.eventname,
            //         RAZ_ORDER_ID: '',
            //         SESSION_ID: this.SESSION_ID,
            //     }),
            //     ADD_TICKET_BOOKING_BODY: JSON.stringify({
            //         EVENT_IMAGE: this.eventImage,
            //         seatIds: this.selectedSeatsIndex,
            //         SEAT_IDS: this.selectedSeatsIDs.toString(),
            //         userId: localStorage.getItem('deviceId'),
            //         BOOKING_CART_ID: '',
            //         AGE_GROUP: this.EVENT_AGE_GROUP,
            //         CGST: this.paymentdata?.CGST,
            //         CGSTPrice: this.paymentdata?.CGSTPrice,
            //         SGST: this.paymentdata?.SGST,
            //         SGSTPrice: this.paymentdata?.SGSTPrice,
            //         IGST: this.paymentdata?.IGST,
            //         IGSTPrice: this.paymentdata?.IGSTPrice,
            //         BOOKING_FEE: this.paymentdata?.bookingFeeRate,
            //         BOOKING_FEE_TYPE: this.paymentdata?.bookingFeeType,
            //         totalPrice: this.paymentdata?.totalPrice,
            //         finalAmount: this.paymentdata?.finalAmount,
            //         totalTaxPrice: this.paymentdata?.totalTaxPrice,
            //         TOTAL_BOOKING_FEE: this.paymentdata?.totalBookingFee,
            //         PAYMENT_METHOD: 'O',
            //         PAYMENT_PLATFORM: 'Website',
            //         USER_TYPE: 'C',
            //         BENEFIT_APPLY: this.BENEFIT_APPLY,
            //         RAZ_SIGNATURE: '',
            //         RAZ_ORDER_ID: '',
            //         bookings: bookingPayload2,
            //         EXTRA_INFORMATION_DATA: this.EXTRA_INFORMATION_DATA ? JSON.stringify(this.EXTRA_INFORMATION_DATA) : '',
            //         USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
            //         USER_MOBILE: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
            //         USER_EMAIL: this.memberId ? localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
            //         USER_NAME: this.memberId ? localStorage.getItem('NAME') : this.user.NAME,
            ADDITIONAL_EMAIL_ID: this.addional.EMAIL,
            ADDITIONAL_USER_NAME: this.addional.NAME,
            ADDITIONAL_MOBILE_NO: this.addional.MOBILE,
            //         HOSTING_TYPE,
            //         discountedTickets: this.paymentdata?.discountedTickets,
            //         reservedCountByType: this.paymentdata?.reservedCountByType,
            //         VENUE_NAME, VENUE_SHORT_CODE,
            //         EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
            //         RESERVE_TICKET_NOS: this.paymentdata?.reservedTickets,
            //         IS_MEMBER: localStorage.getItem('IS_MEMBER') == "M" ? true : false,
            //         IS_PLAN_USED: !!this.selectedmembership?.ID,
            //         IS_COUPON_USED: this.coupanapplies,
            //         COUPON_DETAILS: this.paymentdata?.coupon_details,
            //         IS_RESERVED_TICKETS: this.selectedmembership?.IS_RESERVED_TICKETS,
            //         PLAN_ID: this.selectedmembership?.ID || null,
            //         PLAN_NAME: this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != '' ? this.selectedmembership?.NAME : '',
            //         TOTAL_DISCOUNT_RECIVED: this.paymentdata?.membertotalDiscount,
            //         TEMP_UNIQUE_ID: localStorage.getItem('deviceId'),
            //         BOOKING_DATE_START: this.BOOKING_DATE_START,
            //         BOOKING_DATE_END: this.BOOKING_DATE_END,
            //         CHECK_DATE_START: this.CHECK_DATE_START,
            //         EARLY_ACCESS_DATE: this.EARLY_ACCESS_DATE ? this.datepipe.transform(this.EARLY_ACCESS_DATE, 'yyyy-MM-dd HH:mm:ss') : null,
            //         USER_RESERVED_TICKET_COUNT: this.USER_RESERVED_TICKET_COUNT,
            //         EVENT_NAME, EVENT_SCHEDULE_ID, TRANSACTION_ID, VENUE_ID, EVENT_ID, EVENT_SHORT_CODE, SHOW_TIME, SHOW_DATE,
            //         TICKET_TYPE: this.selectedmembership?.ID ? "M" : "",
            //         DISCOUNT_TYPE: this.selectedmembership?.DISCOUNT_TYPE || null,
            //         DISCOUNT_VALUE: this.selectedmembership?.DISCOUNT_VALUE || 0,
            //         NAME: this.selectedmembership?.NAME || null,
            //         VENUE_CITY_NAME: this.selectedVenue.CITY_NAME,
            //         SESSION_ID: this.SESSION_ID,

            //     })
            // }],


            EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
            SESSION_ID: this.SESSION_ID,
            TEMP_UNIQUE_ID: TEMP_UNIQUE_ID,
            EVENT_IMAGE: this.eventImage,
            AGE_GROUP: this.EVENT_AGE_GROUP,
            RAZ_SIGNATURE: '',
            EVENT_SHORT_CODE,
            seatIds: this.selectedSeatsIndex,
            VENUE_SHORT_CODE,
            TRANSACTION_ID,
            EVENT_DETAILS_ID: EVENT_SCHEDULE_ID,
            TERMS_CONDITIONS: this.TERMS_CONDITIONS,
        }
        // var obj = {
        //     "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
        //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
        //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
        //     "LOG_TYPE": "INFO",
        //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
        //     "LOG_TEXT": "User cart creation",
        //     "USER_DATA": JSON.stringify(bodyyyyy)
        // }

        // this.apiService.actionLogsAdd(obj).subscribe({
        //     next: (data: any) => {
        //     }
        // });

        this.apiService.addCartDetailsdd(bodyyyyy).subscribe({
            next: (responseeeeeee: any) => {
                var obj = {
                    "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                    "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                    "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                    "LOG_TYPE": "INFO",
                    "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                    "LOG_TEXT": "User cart creation response",
                    "USER_DATA": JSON.stringify({
                        'request': bodyyyyy,
                        'response': responseeeeeee
                    })
                }

                this.apiService.actionLogsAdd(obj).subscribe({
                    next: (data: any) => {
                    }
                });
                if (responseeeeeee?.code == '200') {

                    var BOOKING_CART_ID = responseeeeeee.BOOKING_CART_ID;
                    this.paymentdata.finalAmount = responseeeeeee.finalAmount;
                    if (responseeeeeee.totalAmount > 0) {

                        const options = {
                            key: this.RAZOR_PAY_KEY,
                            amount: responseeeeeee.totalAmount * 100,
                            currency: 'INR',
                            name: 'Ticket Khidakee',
                            description: 'Order Payment',
                            order_id: responseeeeeee.RAZ_ORDER_ID,
                            timeout: 600,
                            notes: {
                                Time: this.toMySQLTime(this.selectedTime),
                                Date: this.formatToDDMMYYYY111(this.selectedDate),
                                Venue: this.selectedVenue.name,
                                City: this.selectedVenue.CITY_NAME,
                                ShowName: this.eventname,
                                CouponCode: this.paymentdata?.coupon_details ? this.paymentdata?.coupon_details['CODE'] : null,
                                CouponDiscount: this.paymentdata?.coupon_details ? this.paymentdata?.coupon_details['COUPON_DISCOUNT'] : 0,
                                MembershipName: this.selectedmembership?.NAME || null,
                                DiscountType: this.selectedmembership?.DISCOUNT_TYPE || null,
                                MebershipDiscount: this.selectedmembership?.DISCOUNT_VALUE || 0,

                            },
                            handler: async (data: any) => {

                                const body = {
                                    PAYMENT_FOR: 'O',
                                    PAYMENT_MODE: 'O',
                                    PAYMENT_TYPE: 'O',
                                    TRANSACTION_DATE: this.datepipe.transform(new Date(), 'yyyy-MM-dd'),
                                    TRANSACTION_ID: data.razorpay_payment_id,
                                    TRANSACTION_STATUS: 'Success',
                                    TRANSACTION_AMOUNT: this.paymentdata?.finalAmount,
                                    PAYLOAD: options,
                                    RESPONSE_DATA: data,
                                    RESPONSE_CODE: 200,
                                    MERCHENT_ID: this.RAZOR_PAY_KEY,
                                    RESPONSE_MESSAGE: 'Transaction success',
                                    CLIENT_ID: 1,
                                    MEMBERSHIP_PURCHASE: 0,
                                    EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                                    RAZ_ORDER_ID: responseeeeeee.RAZ_ORDER_ID,
                                    USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                                    SHOW_TIME: this.toMySQLTime(this.selectedTime),
                                    SHOW_DATE: this.formatToDDMMYYYY111(this.selectedDate),
                                    VENUE_NAME: this.selectedVenue.name,
                                    VENUE_CITY: this.selectedVenue.CITY_NAME,
                                    EVENT_NAME: this.eventname,
                                    SESSION_ID: this.SESSION_ID,
                                    EVENT_SCHEDULE_ID: this.EVENT_SCHEDULE_ID,
                                    EVENT_ID: this.eventID,
                                    TEMP_UNIQUE_ID: TEMP_UNIQUE_ID,
                                    BOOKING_DETAILS: '',
                                    SEATIDS: this.selectedSeatsIDs.toString(),
                                    HOSTING_TYPE: this.Hoisting_Type
                                };
                                this.orderSummary = {
                                    items: []
                                };

                                const bookingPayload3 = this.selectedSeats1.map((seat: any) => ({
                                    TICKET_BOOKING_EVENT_ID: this.bookingMeta?.ID,
                                    USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                                    USER_TYPE: 'C',
                                    SEAT_NUMBERS: [`${seat.RN}-${seat.N}`],
                                    SEAT_IDS: seat.id.toString(),
                                    AMOUNT: Number(seat.SP),
                                    SECTION_NAME: seat.SN,
                                    BOOKING_FEE: seat.BF,
                                    BOOKING_FEE_TYPE: seat.BT,
                                    EVENT_ID: this.eventID,
                                    NO_OF_TICKETS: 1,
                                    SHOW_TIME: this.toMySQLTime(this.selectedTime),
                                    SHOW_DATE: this.formatToDDMMYYYY111(this.selectedDate),
                                    VENUE_NAME: this.selectedVenue.name,
                                    VENUE_CITY: this.selectedVenue.CITY_NAME,
                                    EVENT_NAME: this.eventname,
                                    RAZ_ORDER_ID: responseeeeeee.RAZ_ORDER_ID,
                                    SESSION_ID: this.SESSION_ID,
                                    TEMP_UNIQUE_ID: TEMP_UNIQUE_ID,
                                    EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,

                                }));

                                // var obj = {
                                //     "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                //     "LOG_TYPE": "INFO",
                                //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                //     "LOG_TEXT": "Payment Entry",
                                //     "USER_DATA": JSON.stringify(body)
                                // }

                                // this.apiService.actionLogsAdd(obj).subscribe({
                                //     next: (data: any) => {
                                //     }
                                // });
                                setTimeout(() => {
                                    this.apiService.addPaymentTransactions(body).subscribe({
                                        next: (response9: any) => {
                                            var obj = {
                                                "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                "LOG_TYPE": "INFO",
                                                "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                "LOG_TEXT": "Payment Entry Response",
                                                "USER_DATA": JSON.stringify({
                                                    'request': body,
                                                    'response': response9
                                                })
                                            }

                                            this.apiService.actionLogsAdd(obj).subscribe({
                                                next: (data: any) => {
                                                }
                                            });
                                            if (response9?.code == '200' || response9?.code == '201') {
                                                this.updateSeatLayoutWithBookingStatus();
                                                //
                                                //
                                                // let bookings = bookingPayload3;
                                                const HOSTING_TYPE = this.Hoisting_Type;
                                                // const VENUE_NAME = this.selectedVenue.name
                                                // const EVENT_NAME = this.eventname
                                                // const EVENT_SCHEDULE_ID = this.EVENT_SCHEDULE_ID
                                                const TRANSACTION_ID = body.TRANSACTION_ID
                                                // const VENUE_ID = this.selectedVenue.id
                                                // const EVENT_SHORT_CODE = this.eventShortCode
                                                // const EVENT_ID = this.eventID
                                                // const VENUE_SHORT_CODE = this.selectedVenue.venueShortCode
                                                // const SHOW_TIME = this.toMySQLTime(this.selectedTime);
                                                // const SHOW_DATE = this.formatToDDMMYYYY(this.selectedDate);
                                                // const deviceId2 = localStorage.getItem('deviceId');
                                                const payload = {
                                                    // EVENT_IMAGE: this.eventImage,
                                                    // seatIds: this.selectedSeatsIndex,
                                                    // SEAT_IDS: this.selectedSeatsIDs.toString(),
                                                    // userId: deviceId2,
                                                    // BENEFIT_APPLY: this.BENEFIT_APPLY,
                                                    TEMP_HOLD_ID: this.TEMP_HOLD_ID,
                                                    // USER_TYPE: 'C',
                                                    // USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                                                    // USER_EMAIL: this.memberId ? localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
                                                    // USER_NAME: this.memberId ? localStorage.getItem('NAME') : this.user.NAME,
                                                    // USER_MOBILE: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                    ADDITIONAL_EMAIL_ID: this.addional.EMAIL,
                                                    ADDITIONAL_USER_NAME: this.addional.NAME,
                                                    ADDITIONAL_MOBILE_NO: this.addional.MOBILE,
                                                    // AGE_GROUP: this.EVENT_AGE_GROUP,
                                                    // CGST: this.paymentdata?.CGST,
                                                    // CGSTPrice: this.paymentdata?.CGSTPrice,
                                                    // SGST: this.paymentdata?.SGST,
                                                    // SGSTPrice: this.paymentdata?.SGSTPrice,
                                                    // IGST: this.paymentdata?.IGST,
                                                    // IGSTPrice: this.paymentdata?.IGSTPrice,
                                                    // TOTAL_BOOKING_FEE: this.paymentdata?.totalBookingFee,
                                                    // totalPrice: this.paymentdata?.totalPrice,
                                                    // finalAmount: this.paymentdata?.finalAmount,
                                                    // totalTaxPrice: this.paymentdata?.totalTaxPrice,
                                                    // PAYMENT_METHOD: 'O',
                                                    // PAYMENT_PLATFORM: 'Website',
                                                    // BOOKING_CART_ID: BOOKING_CART_ID, 
                                                    razOrderID: data?.razorpay_order_id,
                                                    // bookings, 
                                                    // VENUE_NAME,
                                                    // EVENT_NAME,
                                                    // EVENT_SCHEDULE_ID, 
                                                    // VENUE_ID, EVENT_SHORT_CODE, EVENT_ID, VENUE_SHORT_CODE,
                                                    // SHOW_TIME,
                                                    // SHOW_DATE,
                                                    // IS_MEMBER: localStorage.getItem('IS_MEMBER') == "M" ? true : false,
                                                    // IS_PLAN_USED: !!this.selectedmembership?.ID,
                                                    // IS_COUPON_USED: this.coupanapplies,
                                                    // COUPON_DETAILS: this.paymentdata?.coupon_details,
                                                    // IS_RESERVED_TICKETS: this.selectedmembership?.IS_RESERVED_TICKETS,
                                                    // SEAT_NUMBERS: this.allpayyload?.SEAT_NUMBERS,
                                                    // PLAN_ID: this.selectedmembership?.ID || null,
                                                    // PLAN_NAME: this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != '' ? this.selectedmembership?.NAME : '',
                                                    // TOTAL_DISCOUNT_RECIVED: this.paymentdata?.membertotalDiscount,
                                                    // // SEAT_LAYOUT_JSON: JSON.stringify(this.SCREEN_MASTER.LAYOUT_JSON)
                                                    // BOOKING_DATE_START: this.BOOKING_DATE_START,
                                                    // BOOKING_DATE_END: this.BOOKING_DATE_END,
                                                    // CHECK_DATE_START: this.CHECK_DATE_START,
                                                    // EARLY_ACCESS_DATE: this.EARLY_ACCESS_DATE ? this.datepipe.transform(this.EARLY_ACCESS_DATE, 'yyyy-MM-dd HH:mm:ss') : null,
                                                    // USER_RESERVED_TICKET_COUNT: this.USER_RESERVED_TICKET_COUNT,
                                                    // TICKET_TYPE: this.selectedmembership?.ID ? "M" : "",
                                                    // discountedTickets: this.paymentdata?.discountedTickets,
                                                    // reservedCountByType: this.paymentdata?.reservedCountByType,
                                                    // VENUE_CITY_NAME: this.selectedVenue.CITY_NAME,
                                                    EXTRA_INFORMATION_DATA: this.EXTRA_INFORMATION_DATA ? JSON.stringify(this.EXTRA_INFORMATION_DATA) : '',
                                                    // DISCOUNT_VALUE: this.selectedmembership?.DISCOUNT_VALUE || 0,
                                                    // NAME: this.selectedmembership?.NAME || null,


                                                    SESSION_ID: this.SESSION_ID,
                                                    EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                                                    TEMP_UNIQUE_ID: TEMP_UNIQUE_ID,
                                                    HOSTING_TYPE,
                                                    RESERVE_TICKET_NOS: this.paymentdata?.reservedTickets,
                                                    TRANSACTION_ID,
                                                    RAZ_SIGNATURE: data?.razorpay_signature,
                                                    DISCOUNT_TYPE: this.selectedmembership?.DISCOUNT_TYPE || null,
                                                    BOOKING_FEE: this.paymentdata?.bookingFeeRate,
                                                    BOOKING_FEE_TYPE: this.paymentdata?.bookingFeeType,
                                                    TERMS_CONDITIONS: this.TERMS_CONDITIONS,
                                                };


                                                if (response9?.code == '201') {
                                                    this.toastr.success('Booking successful', 'Success');
                                                    this.BOOKING_CODE = response9.BOOKING_CODE
                                                    this.clearSessionId();

                                                    let qrText = "{'Booking_Code':'" + this.BOOKING_CODE + "'}";
                                                    this.generateQRWithLogo(
                                                        qrText,
                                                        'assets/logo.png'
                                                    ).then(finalQr => {
                                                        this.qrCodeDataURL = finalQr;
                                                        this.loadBookingFlag = false;
                                                        this.ticketData = {
                                                            qrCodeDataURL: this.qrCodeDataURL,
                                                            TERMS_CONDITIONS: this.TERMS_CONDITIONS,
                                                            PLAN_ID: response9.data.PLAN_ID || null,
                                                            PLAN_NAME: response9.data.PLAN_ID != undefined && response9.data.PLAN_ID != '' ? response9.data.PLAN_NAME : '',
                                                            mobileno: this.memberId ? this.addional?.MOBILE ? this.addional.MOBILE : localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                            mobileno1: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                            email: this.memberId ? this.addional?.EMAIL ? this.addional.EMAIL : localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
                                                            ADDITIONAL_EMAIL_ID: this.addional.EMAIL,
                                                            ADDITIONAL_USER_NAME: this.addional.NAME,
                                                            ADDITIONAL_MOBILE_NO: this.addional.MOBILE,
                                                            EVENT_AGE_GROUP: response9.data.AGE_GROUP,
                                                            CITY_NAME: response9.data.CITY_NAME,
                                                            eventTitle: response9.data.EVENT_NAME,
                                                            eventImage: response9.data.EVENT_IMAGE,
                                                            eventDate: this.formatToDDMMYYYY(response9.data.SHOW_DATE),
                                                            eventTime: response9.data.SHOW_TIME,
                                                            eventVenue: response9.data.VENUE_NAME,
                                                            customerName: response9.data.USER_NAME,
                                                            ticketCount: response9.data.NUMBERS_OF_SEATS,
                                                            payMode: 'O',
                                                            reference: TRANSACTION_ID,
                                                            taxFee: response9.data.totalTaxPrice,
                                                            bookingFee: response9.data.TOTAL_BOOKING_FEE,
                                                            discount: response9.data.DISCOUNT_AMOUNT || 0,
                                                            // seatInfo: bodyyyyy.CART_DETAILS,
                                                            // seatInfo: bookingPayload,
                                                            seatInfo: JSON.parse(response9.data.BOOKING_DATA),
                                                            hostingType: response9.data.HOSTING_TYPE,
                                                            bookingId: this.BOOKING_CODE,
                                                            finalAmount: Number(response9.data.finalAmount) || 0,
                                                            totalPrice: Number(response9.data.totalPrice) || 0,
                                                            convenienceFee: Number(response9.data.TOTAL_BOOKING_FEE) + Number(response9.data.totalTaxPrice),
                                                            // convenienceFee: this.paymentdata?.totalBookingFee + this.paymentdata?.totalTaxPrice,
                                                            // coupandiscount: Number(this.paymentdata?.discount) || 0,
                                                            coupandiscount: Number(response9.data.COUPON_DETAILS.COUPON_DISCOUNT) || 0,
                                                            memberdiscount: Number(this.paymentdata?.membertotalDiscount) || 0,
                                                            IS_COUPON_USED: response9.data.IS_COUPON_USED,
                                                            IS_PLAN_USED: response9.data.IS_PLAN_USED,
                                                            MAIN_EVENT_NAME: response9.data.MAIN_EVENT_NAME || '',
                                                        }


                                                        this.activeStep = 5;
                                                    })
                                                        .catch((err: any) => {

                                                            this.qrCodeDataURL = '';
                                                            this.loadBookingFlag = false;
                                                            this.activeStep = 5;
                                                        });
                                                    setTimeout(() => {
                                                        this.changeDetectorRef.detectChanges();
                                                    }, 500)
                                                } else {
                                                    // var obj = {
                                                    //     "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                                                    //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    //     "LOG_TYPE": "INFO",
                                                    //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                    //     "LOG_TEXT": "Booking Data send",
                                                    //     "USER_DATA": JSON.stringify(payload)
                                                    // }

                                                    // this.apiService.actionLogsAdd(obj).subscribe({
                                                    //     next: (data: any) => {
                                                    //     }
                                                    // });

                                                    this.apiService.sendBookingData(payload).subscribe({
                                                        next: (response10: any) => {
                                                            this.clearSessionId();
                                                            var obj = {
                                                                "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                                "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                                "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                                "LOG_TYPE": "INFO",
                                                                "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                                "LOG_TEXT": "Booking Data send",
                                                                "USER_DATA": JSON.stringify({
                                                                    'request': payload,
                                                                    'response': response10
                                                                })
                                                            }

                                                            this.apiService.actionLogsAdd(obj).subscribe({
                                                                next: (data: any) => {
                                                                }
                                                            });
                                                            if (response10?.code == '200' || response10?.code == '409') {
                                                                this.toastr.success('Booking successful', 'Success');

                                                                this.BOOKING_CODE = response10.BOOKING_CODE


                                                                let qrText = "{'Booking_Code':'" + this.BOOKING_CODE + "'}";

                                                                this.generateQRWithLogo(
                                                                    qrText,
                                                                    'assets/logo.png'
                                                                ).then(finalQr => {
                                                                    this.qrCodeDataURL = finalQr;
                                                                    this.loadBookingFlag = false;
                                                                    this.ticketData = {
                                                                        qrCodeDataURL: this.qrCodeDataURL,
                                                                        PLAN_ID: response10.data.PLAN_ID || null,
                                                                        PLAN_NAME: response10.data.PLAN_ID != undefined && response10.data.PLAN_ID != '' ? response10.data.PLAN_NAME : '',
                                                                        EVENT_AGE_GROUP: response10.data.AGE_GROUP,
                                                                        CITY_NAME: response10.data.VENUE_CITY_NAME,
                                                                        mobileno: this.memberId ? this.addional?.MOBILE ? this.addional.MOBILE : localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                                        mobileno1: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                                        email: this.memberId ? this.addional?.EMAIL ? this.addional.EMAIL : localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
                                                                        ADDITIONAL_EMAIL_ID: this.addional.EMAIL,
                                                                        ADDITIONAL_USER_NAME: this.addional.NAME,
                                                                        ADDITIONAL_MOBILE_NO: this.addional.MOBILE,
                                                                        eventTitle: response10.data.EVENT_NAME,
                                                                        eventImage: response10.data.EVENT_IMAGE,
                                                                        eventDate: this.formatToDDMMYYYY(response10.data.SHOW_DATE),
                                                                        eventTime: response10.data.SHOW_TIME,
                                                                        eventVenue: response10.data.VENUE_NAME,
                                                                        customerName: response10.data.USER_NAME,
                                                                        ticketCount: response10.data.NUMBERS_OF_SEATS,
                                                                        payMode: response10.data.PAYMENT_METHOD || 'O',
                                                                        taxFee: response10.data.totalTaxPrice,
                                                                        bookingFee: response10.data.TOTAL_BOOKING_FEE,
                                                                        discount: response10.data.DISCOUNT_AMOUNT || response10.data.DISCOUNT_VALUE || 0,
                                                                        finalAmount: Number(response10.data.finalAmount) || 0,
                                                                        totalPrice: Number(response10.data.totalPrice) || 0,
                                                                        reference: TRANSACTION_ID,
                                                                        // seatInfo: bodyyyyy.CART_DETAILS,
                                                                        seatInfo: JSON.parse(response10.data.BOOKING_DATA),
                                                                        hostingType: response10.data.HOSTING_TYPE,
                                                                        bookingId: this.BOOKING_CODE,
                                                                        convenienceFee: Number(response10.data.TOTAL_BOOKING_FEE) + Number(response10.data.totalTaxPrice),

                                                                        coupandiscount: Number(response10.data.COUPON_DETAILS.COUPON_DISCOUNT) || 0,
                                                                        memberdiscount: Number(this.paymentdata?.membertotalDiscount) || 0,
                                                                        TERMS_CONDITIONS: this.TERMS_CONDITIONS,
                                                                        IS_COUPON_USED: response10.data.IS_COUPON_USED,
                                                                        IS_PLAN_USED: response10.data.IS_PLAN_USED,
                                                                        MAIN_EVENT_NAME: response10.data.MAIN_EVENT_NAME || '',
                                                                    }


                                                                    this.activeStep = 5;
                                                                })
                                                                    .catch((err: any) => {

                                                                        this.qrCodeDataURL = '';
                                                                        this.loadBookingFlag = false;
                                                                        this.activeStep = 5;
                                                                    });



                                                                // this.startCountdown();
                                                            } else if (response10?.code == '400') {
                                                                this.toastr.error(
                                                                    'If money was debited, it will be refunded in 5–7 days.',
                                                                    'Failed To Book Ticket',
                                                                    {
                                                                        timeOut: 5000, // auto-hide in 5s
                                                                        closeButton: true,
                                                                        progressBar: true,
                                                                    }
                                                                );
                                                                setTimeout(() => {
                                                                    this.router.navigate(['/home']).then(() =>
                                                                        window.location.reload()
                                                                    );
                                                                }, 2000);
                                                            } else {
                                                                this.toastr.error('Booking failed', 'Error');
                                                            }
                                                        },
                                                        error: (err) => {
                                                            this.toastr.error('Error sending booking data.', 'Error');
                                                            var obj = {
                                                                "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                                "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                                "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                                "LOG_TYPE": "INFO",
                                                                "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                                "LOG_TEXT": "Booking Data",
                                                                "USER_DATA": JSON.stringify({
                                                                    'request': payload,
                                                                    'response': err
                                                                })
                                                            }


                                                            this.apiService.actionLogsAdd(obj).subscribe({
                                                                next: (data: any) => {
                                                                }
                                                            });
                                                        },
                                                    });


                                                }

                                            } else if (response9?.code == '400') {
                                                this.toastr.error(
                                                    'If money was debited, it will be refunded in 5–7 days.',
                                                    'Failed To Book Ticket',
                                                    {
                                                        timeOut: 5000, // auto-hide in 5s
                                                        closeButton: true,
                                                        progressBar: true,
                                                    }
                                                );
                                                setTimeout(() => {
                                                    this.router.navigate(['/home']).then(() =>
                                                        window.location.reload()
                                                    );
                                                }, 2000);
                                            } else {
                                                this.toastr.error('Something failed', 'Error');
                                            }
                                        },
                                        error: (err) => {
                                            var obj = {
                                                "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                "LOG_TYPE": "INFO",
                                                "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                "LOG_TEXT": "Payment Entry Response",
                                                "USER_DATA": JSON.stringify({
                                                    'request': body,
                                                    'response': err
                                                })
                                            }

                                            this.apiService.actionLogsAdd(obj).subscribe({
                                                next: (data: any) => {
                                                }
                                            });
                                            this.toastr.error('Error sending booking data.', 'Error');
                                            this.loadBookingFlag = false;
                                        }
                                    });
                                }, 5000);

                            },
                            modal: {
                                ondismiss: (res: any) => {
                                    if (this.isFailureProcessing) {
                                        this.loadBookingFlag = false;
                                        return;
                                    }
                                    this.loadBookingFlag = true;
                                    // setTimeout(() => {
                                    // window.location.reload();
                                    // }, 2000);

                                    // );
                                    const body = {
                                        USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                                        PAYMENT_FOR: 'O',
                                        PAYMENT_MODE: 'O',
                                        PAYMENT_TYPE: 'O',
                                        TRANSACTION_DATE: this.datepipe.transform(new Date(), 'yyyy-MM-dd'),
                                        EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                                        RAZ_ORDER_ID: responseeeeeee.RAZ_ORDER_ID,
                                        TRANSACTION_STATUS: 'Cancel',
                                        TRANSACTION_ID: 0,
                                        TRANSACTION_AMOUNT: this.paymentdata?.finalAmount,
                                        PAYLOAD: options,
                                        RESPONSE_DATA: res == 'timeout' ? "Payment session timed out" : 'Transaction cancelled by user',
                                        RESPONSE_CODE: '',
                                        MERCHENT_ID: this.RAZOR_PAY_KEY,
                                        RESPONSE_MESSAGE: res == 'timeout' ? "Payment session timed out" : 'Transaction cancelled by user',
                                        CLIENT_ID: 1,
                                        TICKET_BOOKING_EVENT_ID: this.bookingMeta?.ID,
                                        MEMBERSHIP_PURCHASE: 0,
                                        EVENT_SCHEDULE_ID: this.EVENT_SCHEDULE_ID,
                                        EVENT_ID: this.eventID,
                                        TEMP_UNIQUE_ID: TEMP_UNIQUE_ID,
                                        SESSION_ID: this.SESSION_ID,
                                        BOOKING_DETAILS: '',
                                        SEATIDS: this.selectedSeatsIDs.toString(),
                                        HOSTING_TYPE: this.Hoisting_Type

                                    };
                                    // var obj = {
                                    //     "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                    //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                    //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                    //     "LOG_TYPE": "INFO",
                                    //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                    //     "LOG_TEXT": "Payment Entry",
                                    //     "USER_DATA": JSON.stringify(body)
                                    // }

                                    // this.apiService.actionLogsAdd(obj).subscribe({
                                    //     next: (data: any) => {
                                    //     }
                                    // });
                                    setTimeout(() => {
                                        this.apiService.addPaymentTransactions(body).subscribe({
                                            next: (response: any) => {
                                                var obj = {
                                                    "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                    "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "LOG_TYPE": "INFO",
                                                    "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                    "LOG_TEXT": "Payment Entry Response",
                                                    "USER_DATA": JSON.stringify({
                                                        'request': body,
                                                        'response': response
                                                    })
                                                }

                                                this.apiService.actionLogsAdd(obj).subscribe({
                                                    next: (data: any) => {
                                                    }
                                                });

                                                if (response?.code == '200' || response?.code == '201') {
                                                    this.removeCouponDATAwithoutcalulation();

                                                    this.seatReleaseWithoutJson();
                                                    // if (response?.code == '201') {
                                                    //     this.toastr.success('Booking successful', 'Success');
                                                    //     this.BOOKING_CODE = response.BOOKING_CODE
                                                    //     this.clearSessionId();

                                                    //     let qrText = "{'Booking_Code':'" + this.BOOKING_CODE + "'}";
                                                    //     QRCode.toDataURL(qrText)
                                                    //         .then((url: string) => {
                                                    //             this.qrCodeDataURL = url;
                                                    //             this.loadBookingFlag = false;
                                                    //             this.ticketData = {
                                                    //                 qrCodeDataURL: this.qrCodeDataURL,
                                                    //                 TERMS_CONDITIONS: this.TERMS_CONDITIONS,
                                                    //                 PLAN_ID: this.selectedmembership?.ID || null,
                                                    //                 mobileno: this.memberId ? this.addional?.MOBILE ? this.addional.MOBILE : localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                    //                 email: this.memberId ? this.addional?.EMAIL ? this.addional.EMAIL : localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
                                                    //                 EVENT_AGE_GROUP: this.EVENT_AGE_GROUP,
                                                    //                 CITY_NAME: this.selectedVenue.CITY_NAME,
                                                    //                 eventTitle: this.eventname,
                                                    //                 eventImage: this.eventImage,
                                                    //                 eventDate: this.formatToDDMMYYYY(this.selectedDate),
                                                    //                 eventTime: this.selectedTime,
                                                    //                 eventVenue: this.selectedVenue.name,
                                                    //                 customerName: this.memberId ? localStorage.getItem('NAME') : this.user.NAME,
                                                    // ADDITIONAL_USER_NAME: this.addional?.NAME,
                                                    //                 ticketCount: totalSeats,

                                                    //                 seatInfo: bodyyyyy.CART_DETAILS,
                                                    //                 hostingType: this.Hoisting_Type,
                                                    //                 bookingId: this.BOOKING_CODE,
                                                    //                 finalAmount: Number(this.paymentdata?.finalAmount) || 0,
                                                    //                 totalPrice: Number(this.paymentdata?.totalPrice) || 0,
                                                    //                 convenienceFee: Number(this.paymentdata?.totalBookingFee) + Number(this.paymentdata?.totalTaxPrice),
                                                    //                 // convenienceFee: this.paymentdata?.totalBookingFee + this.paymentdata?.totalTaxPrice,
                                                    //                 coupandiscount: Number(this.paymentdata?.discount) || 0,
                                                    //                 memberdiscount: Number(this.paymentdata?.membertotalDiscount) || 0,

                                                    //             }


                                                    //             this.activeStep = 5;
                                                    //         })
                                                    //         .catch((err: any) => {

                                                    //             this.qrCodeDataURL = '';
                                                    //             this.loadBookingFlag = false;
                                                    //             this.activeStep = 5;
                                                    //         });
                                                    //     setTimeout(() => {
                                                    //         this.changeDetectorRef.detectChanges();
                                                    //     }, 500)
                                                    // } else {
                                                    if (res == 'timeout')
                                                        this.toastr.error('Payment session timed out', 'Timeout', {
                                                            timeOut: 5000, // auto-hide in 5s
                                                            closeButton: true,
                                                            progressBar: true,
                                                        });
                                                    else
                                                        this.toastr.error('Payment was not completed or cancelled by user.', 'Payment Cancelled', {
                                                            timeOut: 5000, // auto-hide in 5s
                                                            closeButton: true,
                                                            progressBar: true,
                                                        });
                                                    this.clearSessionId();
                                                    setTimeout(() => {
                                                        this.router.navigate(['/home']).then(() =>
                                                            window.location.reload()
                                                        );
                                                    }, 2000);
                                                    // }
                                                    // this.updateSeatLayoutWithBookingStatus();
                                                    // } else if (response?.code == '400') {
                                                    //     this.toastr.error(
                                                    //         'If money was debited, it will be refunded in 5–7 days.',
                                                    //         'Failed To Book Ticket',
                                                    //         {
                                                    //             timeOut: 5000, // auto-hide in 5s
                                                    //             closeButton: true,
                                                    //             progressBar: true,
                                                    //         }
                                                    //     );
                                                    //     setTimeout(() => {
                                                    //         this.router.navigate(['/home']).then(() =>
                                                    //             window.location.reload()
                                                    //         );
                                                    //     }, 2000);
                                                }
                                            }, error: (err) => {
                                                var obj = {
                                                    "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                    "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "LOG_TYPE": "INFO",
                                                    "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                    "LOG_TEXT": "Payment Entry Response",
                                                    "USER_DATA": JSON.stringify({
                                                        'request': body,
                                                        'response': err
                                                    })
                                                }

                                                this.apiService.actionLogsAdd(obj).subscribe({
                                                    next: (data: any) => {
                                                    }
                                                });
                                                this.toastr.error('Error sending booking data.', 'Error');
                                                this.loadBookingFlag = false;
                                            }
                                        });
                                    }, 5000);
                                }
                            },
                            prefill: {
                                contact: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                email: this.memberId ? localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
                                name: this.memberId ? localStorage.getItem('NAME') : this.user.NAME,

                            },
                            theme: {
                                color: '#3399cc',
                            },
                        };

                        const razorpay2 = new Razorpay(options);

                        // Add payment failed handler
                        razorpay2.on('payment.failed', (response: any) => {
                            // const existing = document.querySelector('.razorpay-container') as HTMLElement;
                            // if (existing) existing.style.display = 'none';
                            // console.log('existing');
                            // console.log('Payment failed:', response);

                            if (this.isFailureProcessing) {
                                return;
                            }
                            this.isFailureProcessing = true;
                            this.loadBookingFlag = true;
                            const reason = (response?.error?.reason || '').toString().toLowerCase();
                            const description = (response?.error?.description || '').toString().toLowerCase();
                            const source = (response?.error?.source || '').toString().toLowerCase();
                            const step = (response?.error?.step || '').toString().toLowerCase();
                            const isRetryableFailure =
                                description.includes('pin') ||
                                description.includes('otp') ||
                                description.includes('password') ||
                                description.includes('incorrect') ||
                                step.includes('otp') ||
                                step.includes('authentication');
                            const isBankDecline =
                                source.includes('bank') ||
                                description.includes('declined') ||
                                description.includes('bank');
                            if (isRetryableFailure) {
                                this.toastr.error('Payment failed. Please retry.', 'Payment Failed', {
                                    timeOut: 5000,
                                    closeButton: true,
                                    progressBar: true,
                                });
                                this.isFailureProcessing = false;
                                this.loadBookingFlag = false;
                                return;
                            }
                            if (isBankDecline) {
                                this.toastr.error(
                                    'Your bank declined the payment. Please try another payment method or contact your bank.',
                                    'Payment Failed',
                                    {
                                        timeOut: 5000,
                                        closeButton: true,
                                        progressBar: true,
                                    }
                                );
                                this.isFailureProcessing = false;
                                this.loadBookingFlag = false;
                                return;
                            }
                            const body = {
                                USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                                PAYMENT_FOR: 'O',
                                PAYMENT_MODE: 'O',
                                PAYMENT_TYPE: 'O',
                                TRANSACTION_DATE: this.datepipe.transform(new Date(), 'yyyy-MM-dd'),
                                EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                                RAZ_ORDER_ID: responseeeeeee.RAZ_ORDER_ID,
                                TRANSACTION_STATUS: 'Failed',
                                TRANSACTION_ID: response.error.metadata.payment_id,
                                TRANSACTION_AMOUNT: this.paymentdata?.finalAmount,
                                PAYLOAD: options,
                                RESPONSE_DATA: response,
                                RESPONSE_CODE: response.error.code,
                                MERCHENT_ID: this.RAZOR_PAY_KEY,
                                RESPONSE_MESSAGE: 'Transaction Failed',
                                CLIENT_ID: 1,
                                MEMBERSHIP_PURCHASE: 0,
                                EVENT_SCHEDULE_ID: this.EVENT_SCHEDULE_ID,
                                EVENT_ID: this.eventID,
                                TEMP_UNIQUE_ID: TEMP_UNIQUE_ID
                            };
                            var obj = {
                                "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                "LOG_TYPE": "INFO",
                                "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                "LOG_TEXT": "Payment Failed",
                                "USER_DATA": JSON.stringify(body)
                            }

                            this.apiService.actionLogsAdd(obj).subscribe({
                                next: (data: any) => {
                                }
                            });
                            this.apiService.addPaymentTransactions(body).subscribe({
                                next: (responseTx: any) => {
                                    var objTx = {
                                        "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                                        "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        "LOG_TYPE": "INFO",
                                        "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                        "LOG_TEXT": "Payment Entry Response",
                                        "USER_DATA": JSON.stringify(responseTx)
                                    }

                                    this.apiService.actionLogsAdd(objTx).subscribe({
                                        next: (data: any) => {
                                        }
                                    });
                                    this.removeCouponDATAwithoutcalulation();
                                    this.seatReleaseWithoutJson();
                                    this.toastr.error(
                                        'The transaction could not be completed. Please try again or use a different payment method.',
                                        'Payment Failed',
                                        {
                                            timeOut: 5000,
                                            closeButton: true,
                                            progressBar: true,
                                        }
                                    );
                                    this.clearSessionId();
                                    setTimeout(() => {
                                        this.router.navigate(['/home']).then(() =>
                                            window.location.reload()
                                        );
                                    }, 2000);
                                },
                                error: () => {
                                    this.removeCouponDATAwithoutcalulation();
                                    this.seatReleaseWithoutJson();
                                    this.toastr.error(
                                        'The transaction could not be completed. Please try again or use a different payment method.',
                                        'Payment Failed',
                                        {
                                            timeOut: 5000,
                                            closeButton: true,
                                            progressBar: true,
                                        }
                                    );
                                    this.clearSessionId();
                                    setTimeout(() => {
                                        this.router.navigate(['/home']).then(() =>
                                            window.location.reload()
                                        );
                                    }, 2000);
                                }
                            }).add(() => {
                                this.isFailureProcessing = false;
                                this.loadBookingFlag = false;
                            });
                            // this.apiService.addPaymentTransactions(body).subscribe({
                            //     next: (response: any) => {
                            //         var obj = {
                            //             "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                            //             "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                            //             "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                            //             "LOG_TYPE": "INFO",
                            //             "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                            //             "LOG_TEXT": "Payment Entry Response",
                            //             "USER_DATA": JSON.stringify(response)
                            //         }

                            //         this.apiService.actionLogsAdd(obj).subscribe({
                            //             next: (data: any) => {
                            //             }
                            //         });
                            //         // this.loadBookingFlag = false;
                            //         // this.toastr.error(
                            //         //     // 'If money was debited, it will be refunded in 5–7 days.',
                            //         //     'The transaction could not be completed. Please try again or use a different payment method.',
                            //         //     'Payment Failed',
                            //         //     {
                            //         //         timeOut: 5000, // auto-hide in 5s
                            //         //         closeButton: true,
                            //         //         progressBar: true,
                            //         //     }
                            //         // );
                            //         if (response?.code == '200') {
                            //             // setTimeout(() => {
                            //             //     this.router.navigate(['/home']).then(() =>
                            //             //         window.location.reload()
                            //             //     );
                            //             // }, 2000);
                            //             // this.updateSeatLayoutWithBookingStatus();
                            //             this.isFailureProcessing = false;
                            //         }
                            //     }
                            // });

                        });

                        // Open Razorpay modal
                        razorpay2.open();
                    } else {
                        const body = {
                            USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                            PAYMENT_FOR: 'O',
                            PAYMENT_MODE: '',
                            PAYMENT_TYPE: '',
                            TRANSACTION_DATE: this.datepipe.transform(new Date(), 'yyyy-MM-dd'),
                            TRANSACTION_ID: 0,
                            TRANSACTION_STATUS: 'Success',
                            TRANSACTION_AMOUNT: this.paymentdata?.finalAmount,
                            PAYLOAD: '',
                            RESPONSE_DATA: '',
                            RESPONSE_CODE: '',
                            MERCHENT_ID: '',
                            RESPONSE_MESSAGE: '',
                            CLIENT_ID: 1,
                            MEMBERSHIP_PURCHASE: 0,
                            EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                            RAZ_ORDER_ID: responseeeeeee.RAZ_ORDER_ID,
                            EVENT_SCHEDULE_ID: this.EVENT_SCHEDULE_ID,
                            EVENT_ID: this.eventID,
                            SESSION_ID: this.SESSION_ID,
                            TEMP_UNIQUE_ID: TEMP_UNIQUE_ID,
                            BOOKING_DETAILS: '',
                            SEATIDS: this.selectedSeatsIDs.toString(),
                            HOSTING_TYPE: this.Hoisting_Type
                        };
                        this.orderSummary = {
                            items: []
                        };

                        const bookingPayload = this.selectedSeats1.map((seat: any) => ({
                            TICKET_BOOKING_EVENT_ID: this.bookingMeta?.ID,
                            USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                            USER_TYPE: 'C',
                            SEAT_NUMBERS: [`${seat.RN}-${seat.N}`],
                            AMOUNT: Number(seat.SP),
                            SECTION_NAME: seat.SN,
                            BOOKING_FEE: seat.BF,
                            BOOKING_FEE_TYPE: seat.BT,
                            EVENT_ID: this.eventID,
                            NO_OF_TICKETS: totalSeats,
                            SHOW_TIME: this.toMySQLTime(this.selectedTime),
                            SHOW_DATE: this.formatToDDMMYYYY111(this.selectedDate),
                            VENUE_NAME: this.selectedVenue.name,
                            VENUE_CITY: this.selectedVenue.CITY_NAME,
                            EVENT_NAME: this.eventname,
                            RAZ_ORDER_ID: responseeeeeee.RAZ_ORDER_ID,
                            SESSION_ID: this.SESSION_ID,
                            EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                            TEMP_UNIQUE_ID: TEMP_UNIQUE_ID,
                            BOOKING_DETAILS: '',
                            SEATIDS: this.selectedSeatsIDs.toString(),
                            HOSTING_TYPE: this.Hoisting_Type
                        }));
                        // var obj = {
                        //     "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                        //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        //     "LOG_TYPE": "INFO",
                        //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                        //     "LOG_TEXT": "Payment Entry",
                        //     "USER_DATA": JSON.stringify(body)
                        // }

                        // this.apiService.actionLogsAdd(obj).subscribe({
                        //     next: (data: any) => {
                        //     }
                        // });
                        setTimeout(() => {
                            this.apiService.addPaymentTransactions(body).subscribe({
                                next: (response: any) => {
                                    var obj = {
                                        "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                        "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        "LOG_TYPE": "INFO",
                                        "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                        "LOG_TEXT": "Payment Entry Response",
                                        "USER_DATA": JSON.stringify({
                                            'request': body,
                                            'response': response
                                        })
                                    }

                                    this.apiService.actionLogsAdd(obj).subscribe({
                                        next: (data: any) => {
                                        }
                                    });
                                    if (response?.code == '200' || response?.code == '201') {
                                        this.updateSeatLayoutWithBookingStatus();
                                        // let bookings = bookingPayload;
                                        const HOSTING_TYPE = this.Hoisting_Type;
                                        // const VENUE_NAME = this.selectedVenue.name
                                        // const EVENT_NAME = this.eventname
                                        // const EVENT_SCHEDULE_ID = this.EVENT_SCHEDULE_ID
                                        const TRANSACTION_ID = 0
                                        // const VENUE_ID = this.selectedVenue.id
                                        // const EVENT_SHORT_CODE = this.eventShortCode
                                        // const EVENT_ID = this.eventID
                                        // const VENUE_SHORT_CODE = this.selectedVenue.venueShortCode
                                        // const SHOW_TIME = this.toMySQLTime(this.selectedTime);
                                        // const SHOW_DATE = this.formatToDDMMYYYY(this.selectedDate);
                                        // const deviceId2 = localStorage.getItem('deviceId');
                                        const payload = {
                                            // EVENT_IMAGE: this.eventImage,
                                            // seatIds: this.selectedSeatsIndex,
                                            // SEAT_IDS: this.selectedSeatsIDs.toString(),
                                            // userId: deviceId2,
                                            // BENEFIT_APPLY: this.BENEFIT_APPLY,
                                            TEMP_HOLD_ID: this.TEMP_HOLD_ID,
                                            // USER_TYPE: 'C',
                                            // USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                                            // USER_EMAIL: this.memberId ? localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
                                            // USER_NAME: this.memberId ? localStorage.getItem('NAME') : this.user.NAME,
                                            // USER_MOBILE: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                            ADDITIONAL_EMAIL_ID: this.addional.EMAIL,
                                            ADDITIONAL_USER_NAME: this.addional.NAME,
                                            ADDITIONAL_MOBILE_NO: this.addional.MOBILE,
                                            // AGE_GROUP: this.EVENT_AGE_GROUP,
                                            // CGST: this.paymentdata?.CGST,
                                            // CGSTPrice: this.paymentdata?.CGSTPrice,
                                            // SGST: this.paymentdata?.SGST,
                                            // SGSTPrice: this.paymentdata?.SGSTPrice,
                                            // IGST: this.paymentdata?.IGST,
                                            // IGSTPrice: this.paymentdata?.IGSTPrice,

                                            // TOTAL_BOOKING_FEE: this.paymentdata?.totalBookingFee,
                                            // totalPrice: this.paymentdata?.totalPrice,
                                            // finalAmount: this.paymentdata?.finalAmount,
                                            // totalTaxPrice: this.paymentdata?.totalTaxPrice,
                                            // PAYMENT_METHOD: '',
                                            // PAYMENT_PLATFORM: 'Website',
                                            // BOOKING_CART_ID: BOOKING_CART_ID,

                                            razOrderID: responseeeeeee.RAZ_ORDER_ID,
                                            // bookings,

                                            // VENUE_NAME,
                                            // EVENT_NAME,
                                            // EVENT_SCHEDULE_ID,

                                            // VENUE_ID, EVENT_SHORT_CODE, EVENT_ID, VENUE_SHORT_CODE,
                                            // SHOW_TIME,
                                            // SHOW_DATE,


                                            // IS_MEMBER: localStorage.getItem('IS_MEMBER') == "M" ? true : false,
                                            // IS_PLAN_USED: !!this.selectedmembership?.ID,
                                            // IS_COUPON_USED: this.coupanapplies,
                                            // COUPON_DETAILS: this.paymentdata?.coupon_details,
                                            // IS_RESERVED_TICKETS: this.selectedmembership?.IS_RESERVED_TICKETS,
                                            // SEAT_NUMBERS: this.allpayyload?.SEAT_NUMBERS,
                                            // PLAN_ID: this.selectedmembership?.ID || null,
                                            // PLAN_NAME: this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != '' ? this.selectedmembership?.NAME : '',
                                            // TOTAL_DISCOUNT_RECIVED: this.paymentdata?.membertotalDiscount,
                                            // BOOKING_DATE_START: this.BOOKING_DATE_START,
                                            // BOOKING_DATE_END: this.BOOKING_DATE_END,
                                            // CHECK_DATE_START: this.CHECK_DATE_START,
                                            // EARLY_ACCESS_DATE: this.EARLY_ACCESS_DATE ? this.datepipe.transform(this.EARLY_ACCESS_DATE, 'yyyy-MM-dd HH:mm:ss') : null,
                                            // USER_RESERVED_TICKET_COUNT: this.USER_RESERVED_TICKET_COUNT,
                                            // TICKET_TYPE: this.selectedmembership?.ID ? "M" : "",

                                            // DISCOUNT_VALUE: this.selectedmembership?.DISCOUNT_VALUE || 0,
                                            // NAME: this.selectedmembership?.NAME || null,
                                            // discountedTickets: this.paymentdata?.discountedTickets,
                                            // reservedCountByType: this.paymentdata?.reservedCountByType,
                                            // VENUE_CITY_NAME: this.selectedVenue.CITY_NAME,
                                            EXTRA_INFORMATION_DATA: this.EXTRA_INFORMATION_DATA ? JSON.stringify(this.EXTRA_INFORMATION_DATA) : '',

                                            SESSION_ID: this.SESSION_ID,
                                            EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                                            TEMP_UNIQUE_ID: TEMP_UNIQUE_ID,
                                            HOSTING_TYPE,
                                            RESERVE_TICKET_NOS: this.paymentdata?.reservedTickets,
                                            TRANSACTION_ID,
                                            RAZ_SIGNATURE: '',
                                            DISCOUNT_TYPE: this.selectedmembership?.DISCOUNT_TYPE || null,
                                            BOOKING_FEE: this.paymentdata?.bookingFeeRate,
                                            BOOKING_FEE_TYPE: this.paymentdata?.bookingFeeType,
                                            TERMS_CONDITIONS: this.TERMS_CONDITIONS,

                                        };


                                        // var obj = {
                                        //     "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                        //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        //     "LOG_TYPE": "INFO",
                                        //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                        //     "LOG_TEXT": "Booking Data send",
                                        //     "USER_DATA": JSON.stringify(payload)
                                        // }

                                        // this.apiService.actionLogsAdd(obj).subscribe({
                                        //     next: (data: any) => {
                                        //     }
                                        // });
                                        this.apiService.sendBookingData(payload).subscribe({
                                            next: (response: any) => {
                                                this.clearSessionId();
                                                var obj = {
                                                    "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                    "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "LOG_TYPE": "INFO",
                                                    "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                    "LOG_TEXT": "Booking Data",
                                                    "USER_DATA": JSON.stringify({
                                                        'request': payload,
                                                        'response': response
                                                    })
                                                }


                                                this.apiService.actionLogsAdd(obj).subscribe({
                                                    next: (data: any) => {
                                                    }
                                                });
                                                if (response?.code == '200' || response?.code == '409') {
                                                    this.toastr.success('Booking successful', 'Success');
                                                    // this.QR_CODE = response.QR_CODE
                                                    this.BOOKING_CODE = response.BOOKING_CODE;
                                                    // this.BOOKING_PDF = response.BOOKING_PDF
                                                    let qrText = "{'Booking_Code':'" + this.BOOKING_CODE + "'}";
                                                    this.generateQRWithLogo(
                                                        qrText,
                                                        'assets/logo.png'
                                                    ).then(finalQr => {
                                                        this.qrCodeDataURL = finalQr;
                                                        this.loadBookingFlag = false;
                                                        this.ticketData = {
                                                            qrCodeDataURL: this.qrCodeDataURL,
                                                            TERMS_CONDITIONS: this.TERMS_CONDITIONS,
                                                            PLAN_ID: response.data.PLAN_ID || null,
                                                            PLAN_NAME: response.data.PLAN_ID != undefined && response.data.PLAN_ID != '' ? response.data.PLAN_NAME : '',
                                                            mobileno: this.memberId ? this.addional?.MOBILE ? this.addional.MOBILE : localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                            mobileno1: this.memberId ? localStorage.getItem('MOBILE_NO') : this.user.MOBILE,
                                                            email: this.memberId ? this.addional?.EMAIL ? this.addional.EMAIL : localStorage.getItem('EMAIL_ID') : this.user.EMAIL,
                                                            ADDITIONAL_EMAIL_ID: this.addional.EMAIL,
                                                            ADDITIONAL_USER_NAME: this.addional.NAME,
                                                            ADDITIONAL_MOBILE_NO: this.addional.MOBILE,
                                                            EVENT_AGE_GROUP: response.data.AGE_GROUP,
                                                            CITY_NAME: response.data.VENUE_CITY_NAME,
                                                            eventTitle: response.data.EVENT_NAME,
                                                            eventImage: response.data.EVENT_IMAGE,
                                                            eventDate: this.formatToDDMMYYYY(response.data.SHOW_DATE),
                                                            eventTime: response.data.SHOW_TIME,
                                                            eventVenue: response.data.VENUE_NAME,
                                                            customerName: response.data.USER_NAME,
                                                            ticketCount: response.data.NUMBERS_OF_SEATS,
                                                            payMode: response.data.PAYMENT_METHOD || 'C',
                                                            taxFee: response.data.totalTaxPrice,
                                                            bookingFee: response.data.TOTAL_BOOKING_FEE,
                                                            discount: response.data.DISCOUNT_AMOUNT || response.data.DISCOUNT_VALUE || 0,
                                                            // seatInfo: bodyyyyy.CART_DETAILS,
                                                            seatInfo: JSON.parse(response.data.BOOKING_DATA),
                                                            hostingType: response.data.HOSTING_TYPE,
                                                            bookingId: this.BOOKING_CODE,
                                                            finalAmount: Number(response.data.finalAmount) || 0,
                                                            totalPrice: Number(response.data.totalPrice) || 0,
                                                            // convenienceFee: this.paymentdata?.totalBookingFee + this.paymentdata?.totalTaxPrice,
                                                            convenienceFee: Number(response.data.TOTAL_BOOKING_FEE) + Number(response.data.totalTaxPrice),
                                                            coupandiscount: Number(response.data.COUPON_DETAILS.COUPON_DISCOUNT) || 0,
                                                            memberdiscount: Number(this.paymentdata?.membertotalDiscount) || 0,
                                                            IS_COUPON_USED: response.data.IS_COUPON_USED,
                                                            IS_PLAN_USED: response.data.IS_PLAN_USED,
                                                            MAIN_EVENT_NAME: response.data.MAIN_EVENT_NAME || '',
                                                        }


                                                        this.activeStep = 5;
                                                    })
                                                        .catch((err: any) => {

                                                            this.qrCodeDataURL = '';
                                                            this.loadBookingFlag = false;
                                                            this.activeStep = 5;
                                                        });



                                                    // this.startCountdown();
                                                } else if (response?.code == '400') {
                                                    this.toastr.error(
                                                        'If money was debited, it will be refunded in 5–7 days.',
                                                        'Failed To Book Ticket',
                                                        {
                                                            timeOut: 5000, // auto-hide in 5s
                                                            closeButton: true,
                                                            progressBar: true,
                                                        }
                                                    );
                                                    this.clearSessionId();
                                                    setTimeout(() => {
                                                        this.router.navigate(['/home']).then(() =>
                                                            window.location.reload()
                                                        );
                                                    }, 2000);
                                                } else {
                                                    this.toastr.error('Booking failed', 'Error');
                                                }
                                            },
                                            error: (err) => {
                                                this.toastr.error('Error sending booking data.', 'Error');
                                                var obj = {
                                                    "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                                    "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                                    "LOG_TYPE": "INFO",
                                                    "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                                    "LOG_TEXT": "Booking Data",
                                                    "USER_DATA": JSON.stringify({
                                                        'request': payload,
                                                        'response': err
                                                    })
                                                }


                                                this.apiService.actionLogsAdd(obj).subscribe({
                                                    next: (data: any) => {
                                                    }
                                                });
                                            },
                                        });




                                    } else if (response?.code == '400') {
                                        this.toastr.error(
                                            'If money was debited, it will be refunded in 5–7 days.',
                                            'Failed To Book Ticket',
                                            {
                                                timeOut: 5000, // auto-hide in 5s
                                                closeButton: true,
                                                progressBar: true,
                                            }
                                        );
                                        this.clearSessionId();
                                        setTimeout(() => {
                                            this.router.navigate(['/home']).then(() =>
                                                window.location.reload()
                                            );
                                        }, 2000);
                                    } else {
                                        this.toastr.error('Something failed', 'Error');
                                    }
                                },
                                error: (err) => {
                                    var obj = {
                                        "TEMP_UNIQUE_ID": TEMP_UNIQUE_ID,
                                        "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                                        "LOG_TYPE": "INFO",
                                        "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                                        "LOG_TEXT": "Payment Entry Response",
                                        "USER_DATA": JSON.stringify({
                                            'request': body,
                                            'response': err
                                        })
                                    }

                                    this.apiService.actionLogsAdd(obj).subscribe({
                                        next: (data: any) => {
                                        }
                                    });
                                    this.toastr.error('Error sending booking data.', 'Error');
                                    this.loadBookingFlag = false;
                                }
                            });
                        }, 5000);
                    }

                } else if (responseeeeeee?.code == 405) {
                    this.iscancelled = true;
                    const modal = new bootstrap.Modal(document.getElementById('selectSeatCountModalformodelll')!);
                    modal.show();
                    this.loadBookingFlag = false;
                } else if (responseeeeeee?.code == 400) {
                    this.toastr.error('Something went wrong while booking.', 'Error');
                    sessionStorage.setItem('wrongdata', 'y');
                    this.clearSessionId();
                    this.loadBookingFlag = false;
                    setTimeout(() => {
                        window.location.reload();
                    }, 2000);
                } else {
                    this.loadBookingFlag = false;
                    this.toastr.error('Booking failed', 'Error');
                }
            },
            error: () => {
                this.toastr.error('Error while booking', 'Error');
                this.loadBookingFlag = false;
            },
        });
        // }
    }

    BOOKING_PDF: any

    continue() {
        const bookingPayload = this.orderSummary.items.map(
            (item: any, index: number) => ({
                TICKET_BOOKING_EVENT_ID: this.bookingMeta?.ID,
                USER_ID: this.userID,
                USER_TYPE: 'C',
                SEAT_NUMBERS: null,
                AMOUNT: item.price,
                SECTION_NAME: item.event,
                EVENT_ID: this.eventID,
                NO_OF_TICKETS: item.booked,
                BOOKING_FEE: item.BOOKING_FEE,
                BOOKING_FEE_TYPE: item.BOOKING_FEE_TYPE
            })
        );

        //
        let bookings = bookingPayload;
        const HOSTING_TYPE = this.Hoisting_Type;
        const deviceId2 = localStorage.getItem('deviceId');
        const payload = {
            bookings, HOSTING_TYPE,
            seatIds: this.selectedSeatsIndex,
            SEAT_IDS: this.selectedSeatsIDs.toString(),
            userId: deviceId2,
            BOOKING_DATE_START: this.BOOKING_DATE_START,
            BOOKING_DATE_END: this.BOOKING_DATE_END,
            CHECK_DATE_START: this.CHECK_DATE_START,
            EARLY_ACCESS_DATE: this.EARLY_ACCESS_DATE,
        };

        this.apiService.sendBookingData(payload).subscribe({
            next: (response: any) => {
                if (response?.code == '200') {
                    this.toastr.success('Booking successful', 'Success');
                } else {
                    this.toastr.error('Booking failed', 'Error');
                }
            },
            error: () => {
                this.toastr.error('Error sending booking data.', 'Error');
            },
        });
    }

    previous() {
        this.stopAllTimers();
        const target = document.getElementById('tugoz-container') as HTMLElement;
        if (target) {
            target.style.display = 'none';
        }
        if (this.activeStep == 2) {
            this.selectedTime = null;

        }
        if (this.activeStep > 1) {
            if (this.activeStep == 4) {
                //
                this.removeCouponDATAwithoutcalulation();

                this.releasetticket();
                // this.removecutponnn();
                // this.removefromQueue();
                // this.removemembership();
                //
            }
            this.activeStep--;

            this.clearmembershipnew();
            this.updateStepTitle();
        }


    }
    goToStep(stepNumber: number) {
        if (stepNumber < this.activeStep) {
            this.activeStep = stepNumber;
        } else if (stepNumber == this.activeStep) {
            return;
        }
    }

    updateStepTitle() {
        this.currentStepTitle = this.stepTitles[this.activeStep] || 'Event';
    }
    /**
     * Goes back to the previous step.
     */
    // previous() {
    // if (this.activeStep > 1) {
    // this.activeStep--;
    // //
    // } else {
    // //
    // }
    // }

    //------------------------------------- code for calender logic ------------------------------------- //

    weekdays: string[] = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    currentMonth: any;
    currentYear: any;
    currentMonthName: string = '';
    calendarDays: any = []; // Array to hold all day objects, including null for empty cells
    // selectedDate: Date | null = null;

    private dateStatuses: {
        [key: string]: 'available' | 'fast-filling' | 'sold-out';
    } = {
            // '2025-06-05': 'fast-filling',
            // '2025-06-10': 'sold-out',
            // '2025-06-15': 'fast-filling',
            // '2025-06-20': 'available',
            // '2025-06-25': 'sold-out'
        };

    renderCalendar(): void {
        this.calendarDays = []; // Clear previous days
        const firstDayOfMonth = new Date(
            this.currentYear,
            this.currentMonth,
            1
        ).getDay(); // 0 = Sunday, 6 = Saturday
        const daysInMonth = new Date(
            this.currentYear,
            this.currentMonth + 1,
            0
        ).getDate(); // Last day of the month

        const monthNames = [
            'January',
            'February',
            'March',
            'April',
            'May',
            'June',
            'July',
            'August',
            'September',
            'October',
            'November',
            'December',
        ];
        this.currentMonthName = monthNames[this.currentMonth].toUpperCase();

        // Add empty cells for the days before the 1st of the month
        for (let i = 0; i < firstDayOfMonth; i++) {
            this.calendarDays.push(null); // Use null for empty placeholder
        }

        const today = new Date();
        const todayDateOnly = new Date(
            today.getFullYear(),
            today.getMonth(),
            today.getDate()
        );

        // Add date cells
        for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
            const date = new Date(this.currentYear, this.currentMonth, dayNum);
            const fullDateKey = `${this.currentYear}-${String(
                this.currentMonth + 1
            ).padStart(2, '0')}-${String(dayNum).padStart(2, '0')}`;
            const status = this.dateStatuses[fullDateKey] || 'available';

            let cssClasses = [`status-${status}`];
            let isClickable = true;

            if (date < todayDateOnly) {
                cssClasses.push('inactive');
                isClickable = false;
            }

            // Check if sold out
            if (status == 'sold-out') {
                cssClasses.push('unavailable');
                isClickable = false;
            }

            const isToday = date.toDateString() == today.toDateString();
            const isSelected = this.selectedDate
                ? date.toDateString() == this.selectedDate.toDateString()
                : false;

            this.calendarDays.push({
                date: date,
                dayOfMonth: dayNum,
                isCurrentMonth: true, // For now, all rendered days are current month
                isToday: isToday,
                isSelected: isSelected,
                status: status,
                cssClass: cssClasses.join(' '),
                isClickable: isClickable,
            });
        }
    }

    selectDate1(day: any | null): void {
        if (day && day.isClickable) {
            // Deselect previous
            if (this.selectedDate) {
                const prevSelectedDay = this.calendarDays.find(
                    (d: any) =>
                        d?.date.toDateString() == this.selectedDate?.toDateString()
                );
                if (prevSelectedDay) {
                    prevSelectedDay.isSelected = false;
                    prevSelectedDay.cssClass = prevSelectedDay.cssClass.replace(
                        ' selected',
                        ''
                    );
                }
            }

            // Select new
            day.isSelected = true;
            day.cssClass += ' selected';
            this.selectedDate = day.date;
            // console.log('1', this.selectedDate)
            const dateKey = this.formatDateKey(day.date);
            this.times = this.availableShowTimes[dateKey] || [];
        }
    }

    private formatDateKey(date: Date): string {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const dayStr = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${dayStr}`;
    }


    changeMonth(delta: number): void {
        this.currentMonth += delta;
        if (this.currentMonth > 11) {
            this.currentMonth = 0;
            this.currentYear++;
        } else if (this.currentMonth < 0) {
            this.currentMonth = 11;
            this.currentYear--;
        }
        this.renderCalendar();
    }

    playName: string = '';
    playId: string = '';
    playtype: string = '';
    retriveimgUrl = this.apiService.retriveimgUrl;


    pdfurl = ''
    isOk = true;
    namepatt = /[a-zA-Z][a-zA-Z ]+/;
    city: any[] = [];
    E_ID: any = null;

    theatreId: any;
    cityId: any = [];
    isSpinning: boolean = false;
    SN: string = "";
    SP: any;
    LAYOUT_NAME_LIST: any[] = [];
    ROWS_IN_SECTION: any = "";
    SEATS_IN_ONE_ROW_OF_SECTION: any = "";
    SECTIONS: any[] = [];
    LAYOUT_JSON: any = [];
    Edit_ID: any = null;
    isVisible = false;
    IA: boolean = false;
    AR: any = 0;
    ID = false;
    CS = 'LTR';
    RS = 'TTB';
    SectionDemo: any[] = [];
    Step = 0;
    nzLoading: boolean = false;
    oldi: any;
    oldj: any;
    oldk: any;
    multicheck: boolean = false;
    isLayoutNameSpinning: boolean = false;
    ISSWN: boolean = false;
    SCREEN_ID: any = 0;
    THEATER_SCREEN_DETAILS_ID: any;
    isVisibleAdd: boolean = false;
    theater: any = [];
    image: any = '';
    fileURL: any;
    ACTUAL_LAYOUT_IMAGE: any;
    SCREEN_MASTER: any = [
        {
            VENUE_ID: '',
            LAYOUT_JSON: []
        }
    ];

    SCREENNAME: any = '';
    SCREENDATA: any[] = [];
    totalRecords = 10;
    pageIndex = 1;
    loadingRecordsScreen = false;
    pageSize = 10;
    drawerVisible: boolean = false;
    drawerTitle = "Add New Screen";
    drawerData: any;
    SCREEN_NAME: any = '';
    SHORT_CODE: any = '';
    ACTUALLAYOUTIMAGE: any = '';
    height = '86vh';
    paddingValue: any = '10px';
    SofaPrice = 0;
    sofai: any;
    sofaj: any;
    sofak: any;
    seatAR: any = 0;
    SofaCount: any = 0;
    SofaValue: any;
    isVisibleSofa = false;
    isOkLoading = false;
    Sofa_Value: boolean = false;
    ii: any;
    jj: any;
    kk: any;
    seatIS: any = null;
    seatID: any = null;
    seatN: any = null;
    rowRN: any = null;
    seatH: any = null;
    seatIHS: any = null;
    seatIH: any = null;
    seatST: any = null;
    seatSP: any = null;
    seatVIP: any = null;
    seatD: any = null;
    seatSNA: any = null;
    seatSN: any = null;
    sectionC: any;
    IconsVisible: any = false;
    TitleRow: any;
    TaskValue: any = '';
    RowShowArray: any;
    CloumArray: any;
    MulipleToAdd: any = 'S';
    EndRow: any;
    EndCol: any;
    seatnull = "--";
    seatDoor = "Door";




    getRowName(i: any) {
        let name = '';
        let index: any = i;
        while (index >= 0) {
            name = String.fromCharCode(65 + (index % 26)) + name;
            index = Math.floor(index / 26) - 1;
        }
        return name;
    }




    resetvalueMouse() {
        if (this.SCREEN_ID != null) {
            this.SCREEN_MASTER.LAYOUT_JSON.forEach((r: any) => {
                r['R'].forEach((row: any) => {
                    row.M = 0;
                    row['ST'].forEach((seats: any) => {
                        seats.IB = 'A';
                        seats.M = false;
                        if (seats.W == 100) {
                            if (seats.ST != "F") {
                                seats.W = 20;
                            } else {
                                if (seats.SV == 0 || !seats.SV)
                                    seats.W = 0;
                                else
                                    seats.W = 20 * seats.SV;
                            }
                        }
                        if (seats.H == 100) {
                            if (seats.ST != "F") {
                                seats.H = 20;
                            } else {
                                if (seats.SV == 0)
                                    seats.H = 0;
                                else
                                    seats.H = 20;
                            }
                        }
                    });
                });
            });
            this.SectionDemo.forEach((r: any) => {
                r.NEW = 0;
            });
        }
    }

    getLayoutNames(): void {
        this.isLayoutNameSpinning = true;

        // this._api.getSeatLayoutMaster(0, 0, "NAME", "ASC", " AND STATUS = 1").subscribe(data => {
        // if (data["code"] == 200) {
        // this.isLayoutNameSpinning = false;
        // this.LAYOUT_NAME_LIST = data['data'];
        // }
        // }, (err: any) => {
        // this.message.error("Server Not Found", '');
        // });
    }

    @HostListener('document:keydown', ['$event'])
    onKeyDown(event: KeyboardEvent) {
        if (event.key == 'Shift') {
            this.multicheck = true;
        }
    }

    @HostListener('document:keyup', ['$event'])
    onKeyUp(event: KeyboardEvent) {
        if (event.key == 'Shift') {
            this.multicheck = false;
            this.oldi = undefined;
            this.oldj = undefined;
            this.oldk = undefined;
        }
    }


    ArchpossitionSide(i: any, j: any, k: any) {
        if (this.SCREEN_ID != null) {
            return this.SCREEN_MASTER.LAYOUT_JSON[i]['R'][j]['ST'][k]['AT'] + "px";
        } else {
            return ''
        }
    }

    margingTopSide(i: any, j: any, k: any) {
        if (this.SCREEN_ID != null) {

            return this.SCREEN_MASTER.LAYOUT_JSON[i]['R'][j]['ST'][k]['MT'] + "px";
        }
        return ''

    }

    k = -1;
    i = -1;
    section: any;
    seat: any



    openPopConfirm: boolean = false;

    seatLayoutDrawerTitleTemplate: any = '';

    //// Only number
    omit(event: any) {
        const charCode = event.which ? event.which : event.keyCode;
        if (charCode > 31 && (charCode < 48 || charCode > 57)) {
            return false;
        }
        return true;
    }

    j = -1;
    row: any;

    back() {
        this.seatLayoutDrawerTitleTemplate = '';
        this.Step = 0;
        this.zoomLevel = 0.8;
        this.paddingValue = 0 + 'px';
    }

    scale: number = 1;
    scaleStep: number = 0.1;

    @HostListener('wheel', ['$event'])
    onWheelScroll(event: WheelEvent) {
        if (event.ctrlKey) {
            event.preventDefault();

            if (event.deltaY < 0) {
                this.scale = Math.min(this.scale + this.scaleStep, 1);
            } else {
                this.scale = Math.max(this.scale - this.scaleStep, 0.4);
            }

            this.applyManualZoom();
        }
    }

    get groupedSeats(): any[] {
        const grouped = this.selectedSeats1.reduce((acc, seat) => {
            const section = acc.find((group: any) => group.SN == seat.SN);
            if (section) {
                section.seats.push(seat);
            } else {
                acc.push({ SN: seat.SN, BF: seat.BF, BT: seat.BT, RN: seat.RN, seats: [seat] });
            }
            return acc;
        }, []);
        return grouped;
    }

    private groupSeats(): void {
        this.groupedSeats2 = this.selectedSeats1.reduce((acc: any[], seat: any) => {

            // Group by SN
            let section = acc.find(s => s.SN === seat.SN);
            if (!section) {
                section = { SN: seat.SN, levels: [] };
                acc.push(section);
            }

            // Group by SG (Level)
            let levelGroup = section.levels.find((l: any) => l.SG === seat.SG);
            if (!levelGroup) {
                levelGroup = {
                    SG: seat.SG,
                    seats: []
                };
                section.levels.push(levelGroup);
            }

            // Check if same seat already added (for sofa grouping)
            let existingSeat = levelGroup.seats.find((s: any) =>
                s.RN === seat.RN && s.N === seat.N
            );

            if (existingSeat) {
                // Sofa → increase capacity
                if (seat.ST === 'F') {
                    existingSeat.capacity++;
                }
            } else {
                levelGroup.seats.push({
                    RN: seat.RN,
                    N: seat.N,
                    ST: seat.ST,
                    capacity: seat.ST === 'F' ? 1 : null
                });
            }

            return acc;

        }, []);
    }

    selectedSeatsIndex: any = [];
    selectedSeatsIDs: any = [];
    // showArrows(row: any, seat: any, i: number, j: number, k: number, isVisible: boolean, section: any): void {
    // this.ii = i;
    // this.jj = j;
    // this.kk = k;
    // this.RowShowArray = this.SCREEN_MASTER.LAYOUT_JSON[i].R;
    // this.CloumArray = this.SCREEN_MASTER.LAYOUT_JSON[i].R[j].ST;
    // this.MulipleToAdd = 'S';





    // if (seat.N != 0 && (seat.SNA == 0 || (seat.SNA == 1 && !seat.IS)) && seat.IB != 'B') {
    // if (this.SCREEN_ID != null) {
    // const selectedSeat = {
    // N: seat.N,
    // SP: seat.SP || 'Not Set',
    // ST: seat.ST,
    // VIP: seat.VIP,
    // IH: seat.IH,
    // IHS: seat.IHS,
    // SN: section.SN,
    // RN: row.RN
    // };

    // // ✅ Check if this seat is already selected → Remove ONLY that seat
    // const existingIndex = this.selectedSeats1.findIndex(
    // s => s.N == seat.N && s.SN == section.SN && s.RN == row.RN
    // );

    // if (existingIndex != -1) {
    // // Remove the selected seat
    // const deselectedSeat = this.selectedSeats1[existingIndex];
    // this.selectedSeats1.splice(existingIndex, 1);

    // // Remove all related indexes for the group
    // this.selectedSeatsIndex = this.selectedSeatsIndex.filter((index: { split: (arg0: string) => { (): any; new(): any; map: { (arg0: NumberConstructor): [any, any, any]; new(): any; }; }; }) => {
    // const [ii, jj, kk] = index.split('-').map(Number);
    // // Keep only indexes NOT in the group
    // return !(ii == i && jj == j && kk >= k && kk < k + this.selectedSeatCount);
    // });

    // return;
    // }

    // if (this.selectedSeatCount && this.selectedSeats1.length >= this.selectedSeatCount) {
    // this.toastr.info(`You can select up to ${this.selectedSeatCount} seats.`);
    // return;
    // }

    // // ✅ If not selected and limit not reached
    // if (this.selectedSeatCount && this.selectedSeats1.length < this.selectedSeatCount) {
    // const seatsNeeded = this.selectedSeatCount - this.selectedSeats1.length;

    // const rowSeats = row.ST;
    // const startIndex = k;
    // const groupToSelect = [];

    // for (let offset = 0; offset < seatsNeeded; offset++) {
    // const seatIndex = startIndex + offset;
    // if (seatIndex >= rowSeats.length) break;

    // const targetSeat = rowSeats[seatIndex];

    // if (
    // targetSeat &&
    // targetSeat.N != 0 &&
    // targetSeat.SNA == 0 &&
    // targetSeat.IB != 'B' &&
    // !this.selectedSeats1.some(
    // s => s.N == targetSeat.N && s.SN == section.SN && s.RN == row.RN
    // )
    // ) {
    // groupToSelect.push({
    // N: targetSeat.N,
    // SP: targetSeat.SP || 'Not Set',
    // ST: targetSeat.ST,
    // VIP: targetSeat.VIP,
    // IH: targetSeat.IH,
    // IHS: targetSeat.IHS,
    // SN: section.SN,
    // RN: row.RN,
    // PR: targetSeat.PR
    // });
    // } else {
    // // If any one seat is not available, stop and alert
    // this.toastr.info(`Cannot select ${this.selectedSeatCount} seats. Not enough seats are available on the right side..`);
    // if (offset == 0) {
    // alert(`Seat ${targetSeat?.N} is not available.`);
    // }
    // break;
    // }
    // }

    // // ✅ Push only up to seatsNeeded
    // this.selectedSeats1.push(...groupToSelect.slice(0, seatsNeeded));
    // groupToSelect.slice(0, seatsNeeded).forEach((s, offset) => {
    // const seatIndex = `${i}-${j}-${k + offset}`;
    // this.selectedSeatsIndex.push(seatIndex);
    // });

    // if (isVisible && groupToSelect.length) {
    // const firstSeat = groupToSelect[0];
    // this.IconsVisible = true;
    // this.TitleRow = "Changes On " + row.RN + '-' + firstSeat.N;
    // this.selectedSeatDetails = firstSeat;
    // this.rowRN = row.RN;
    // this.seatIS = seat.IS;
    // this.seatID = seat.ID;
    // this.seatN = seat.N;
    // this.seatH = seat.H;
    // this.seatIH = seat.IH;
    // this.seatIHS = seat.IHS;
    // this.seatST = seat.ST;
    // this.seatSP = seat.SP;
    // this.seatVIP = seat.VIP;
    // this.seatD = seat.D;
    // this.seatSNA = seat.SNA;
    // this.seatAR = seat.AR;
    // }
    // }


    // // Visual Reset
    // if (seat.H != 0 && !isVisible && seat.ST != 'F') {
    // seat.H = 20;
    // }

    // if (!isVisible && seat.ST != 'F') {
    // seat.W = 20;
    // }
    // }

    // }
    // //
    // }

    showArrows(
        row: any,
        seat: any,
        i: number,
        j: number,
        k: number,
        isVisible: boolean,
        section: any
    ): void {
        this.ii = i;
        this.jj = j;
        this.kk = k;
        this.RowShowArray = this.SCREEN_MASTER.LAYOUT_JSON[i].R;
        this.CloumArray = this.SCREEN_MASTER.LAYOUT_JSON[i].R[j].ST;
        this.MulipleToAdd = 'S';
        // console.log('seat', seat,this.selectedSeats1.length, this.selectedSeatCount);

        {
            if (
                seat.N != 0 &&
                (seat.SNA == 0 || (seat.SNA == 1 && !seat.IS)) &&
                seat.IB != 'B' &&
                seat.IB != 'P'
            ) {
                if (this.SCREEN_ID != null) {
                    // const selectedSeat = {
                    // N: seat.N,
                    // SP: seat.SP || 'Not Set',
                    // ST: seat.ST,
                    // VIP: seat.VIP,
                    // IH: seat.IH,
                    // IHS: seat.IHS,
                    // SN: section.SN,
                    // RN: row.RN,
                    // id: seat.id
                    // };

                    // ✅ Check if this seat is already selected → Remove ONLY that seat
                    // const existingIndex = this.selectedSeats1.findIndex(
                    // (s) => s.N == seat.N && s.SN == section.SN && s.RN == row.RN
                    // );
                    var count = 1;
                    if (seat.ST == 'F') {
                        count = Number(seat.SV)

                        for (let offset = 0; offset < count; offset++) {


                            const existingIndex = this.selectedSeats1.findIndex(
                                (s) => s.id == seat.id + offset
                            );
                            if (existingIndex != -1) {
                                // Remove the selected seat
                                // const deselectedSeat = this.selectedSeats1[existingIndex];

                                this.selectedSeats1.splice(existingIndex, 1);
                                this.selectedSeatsIDs.splice(existingIndex, 1);

                                // Remove all related indexes for the group
                                this.selectedSeatsIndex = this.selectedSeatsIndex.filter(
                                    (index: {
                                        split: (arg0: string) => {
                                            (): any;
                                            new(): any;
                                            map: {
                                                (arg0: NumberConstructor): [any, any, any];
                                                new(): any;
                                            };
                                        };
                                    }) => {
                                        const [ii, jj, kk] = index.split('-').map(Number);
                                        // Keep only indexes NOT in the group
                                        return !(
                                            ii == i &&
                                            jj == j &&
                                            kk >= k &&
                                            kk < k + this.selectedSeatCount
                                        );
                                    }
                                );
                                if (offset + 1 == count) {
                                    this.groupSeats();
                                    return;

                                }
                            }
                        }
                    }
                    else {
                        const existingIndex = this.selectedSeats1.findIndex(
                            (s) => s.id == seat.id
                        );

                        if (existingIndex != -1) {
                            // Remove the selected seat
                            // const deselectedSeat = this.selectedSeats1[existingIndex];

                            this.selectedSeats1.splice(existingIndex, 1);
                            this.selectedSeatsIDs.splice(existingIndex, 1);

                            // Remove all related indexes for the group
                            this.selectedSeatsIndex = this.selectedSeatsIndex.filter(
                                (index: {
                                    split: (arg0: string) => {
                                        (): any;
                                        new(): any;
                                        map: {
                                            (arg0: NumberConstructor): [any, any, any];
                                            new(): any;
                                        };
                                    };
                                }) => {
                                    const [ii, jj, kk] = index.split('-').map(Number);
                                    // Keep only indexes NOT in the group
                                    return !(
                                        ii == i &&
                                        jj == j &&
                                        kk >= k &&
                                        kk < k + this.selectedSeatCount
                                    );
                                }
                            );
                            this.groupSeats();
                            return;
                        }
                    }
                    // console.log(seat.ST, Number(seat.SV), (this.selectedSeatCount - this.selectedSeats1.length));
                    if (seat.ST == 'F' && Number(seat.SV) > (this.selectedSeatCount - this.selectedSeats1.length)) {
                        this.toastr.warning('The sofa has a seating capacity of ' +
                            seat.SV + '. Kindly check remaining seat count.');
                        return;
                    }

                    if (
                        this.selectedSeatCount &&
                        this.selectedSeats1.length >= this.selectedSeatCount
                    ) {
                        this.selectedSeats1 = [];
                        this.selectedSeatsIDs = [];
                        this.selectedSeatsIndex = [];
                        this.PRSelectedSeatCount = 0;

                        // this.toastr.info(
                        // `Previous seats cleared. Please select new ${this.selectedSeatCount} seats.`
                        // );
                    }
                    // if (
                    // this.selectedSeatCount &&
                    // this.selectedSeats1.length >= this.selectedSeatCount
                    // ) {
                    // this.toastr.info(
                    // `You can select up to ${this.selectedSeatCount} seats.`
                    // );
                    // return;
                    // }
                    const IS_MEMBER =
                        localStorage.getItem('IS_MEMBER') == 'M' ? true : false;

                    // ✅ If not selected and limit not reached
                    // console.log(this.selectedSeatCount, this.selectedSeats1);
                    if (
                        this.selectedSeatCount &&
                        this.selectedSeats1.length < this.selectedSeatCount
                    ) {
                        let seatsNeeded = this.selectedSeatCount - this.selectedSeats1.length;

                        const rowSeats = row.ST;
                        const startIndex = k;
                        const groupToSelect = [];

                        let premiumSeatCount = this.selectedSeats1.filter((s) => s.PR).length;
                        // console.log('seatsNeeded', seatsNeeded);
                        for (let offset = 0; offset < rowSeats.length; offset++) {
                            const seatIndex = startIndex + offset;
                            if (seatIndex >= rowSeats.length) break;
                            if (rowSeats[seatIndex].ST == 'F' && Number(rowSeats[seatIndex].SV) > (seatsNeeded - groupToSelect.length)) break;
                            if (seatsNeeded == groupToSelect.length) break;
                            const targetSeat = rowSeats[seatIndex];

                            if (
                                targetSeat &&
                                targetSeat.N != 0 &&
                                targetSeat.SNA == 0 &&
                                targetSeat.IB != 'B' &&
                                targetSeat.IB != 'P' &&
                                !this.selectedSeats1.some(
                                    (s) => s.id == targetSeat.id
                                )

                            ) {
                                if (targetSeat.PR) {
                                    if (
                                        !IS_MEMBER ||
                                        !this.memberId ||
                                        !this.selectedmembership?.ID
                                    ) {
                                        if (offset == 0) {
                                            this.toastr.warning(
                                                'Only members can book Reserved seats.'
                                            );
                                            break;
                                        } else {
                                            // this.toastr.warning(
                                            //     'Not enough regular seats are available on the right side.'
                                            // );
                                            break;
                                        }
                                    }

                                    let remainingSeats = this.ALREADY_USED_COUNT == 0 ?
                                        this.planselecteduseddata.NO_OF_RESERVED_SEATS -
                                        this.planselecteduseddata.USED_QUOTA :
                                        this.ALREADY_USED_COUNT == 1 && (this.planselecteduseddata.NO_OF_RESERVED_SEATS -
                                            this.planselecteduseddata.USED_QUOTA >= 1) ? 1 : this.ALREADY_USED_COUNT == 2 ? 0 : 0;

                                    if (this.USED_COUNT != undefined && this.USED_COUNT <= 0) {
                                        this.toastr.warning(
                                            'Your membership quota has been fully used.Please select regular seats.'
                                        );
                                        break;
                                    }
                                    if (remainingSeats <= 0) {
                                        this.toastr.warning(
                                            'Your membership’s reserved seat quota for this event has been completely used.Please select regular seats.'
                                        );
                                        break;
                                    }

                                    let maxSelectableSeats = Math.min(remainingSeats, 2);

                                    const selectedPRSeats = this.selectedSeats1.filter(
                                        (s) => s.PR
                                    ).length;

                                    const remainingAllowedSeats =
                                        maxSelectableSeats - selectedPRSeats;

                                    if (remainingAllowedSeats <= 0) {
                                        this.toastr.warning(
                                            `You can select only ${maxSelectableSeats} Reserved seat(s) for your membership.`
                                        );
                                        break;
                                    }

                                    if (seatsNeeded > remainingAllowedSeats) {
                                        seatsNeeded = remainingAllowedSeats;
                                    }

                                    premiumSeatCount++;
                                }

                                groupToSelect.push({
                                    N: targetSeat.N,
                                    SP: targetSeat.SP || 'Not Set',
                                    ST: targetSeat.ST,
                                    VIP: targetSeat.VIP,
                                    IH: targetSeat.IH,
                                    id: targetSeat.id,
                                    IHS: targetSeat.IHS,
                                    SG: targetSeat.SG,
                                    SN: section.SN,
                                    BT: section.BT,
                                    BF: section.BF,
                                    RN: row.RN,
                                    PR: targetSeat.PR,
                                });
                            } else {
                                // this.toastr.info(
                                //     `Cannot select ${this.selectedSeatCount} seats. Not enough seats are available on the right side..`
                                // );
                                // console.log(row.RN, this.SCREEN_MASTER.LAYOUT_JSON[i].R[j].RN)

                                if (offset == 0) {
                                    // alert(`Seat ${targetSeat?.N} is not available.`);
                                }
                                if (row.RN == this.SCREEN_MASTER.LAYOUT_JSON[i].R[j].RN)
                                    continue;
                                else
                                    break;
                            }
                        }

                        this.selectedSeats1.push(...groupToSelect.slice(0, seatsNeeded));
                        groupToSelect.slice(0, seatsNeeded).forEach((s, offset) => {
                            const seatIndex = `${i}-${j}-${k + offset}`;
                            this.selectedSeatsIndex.push(seatIndex);
                            this.selectedSeatsIDs.push(s.id);
                        });


                        this.PRSelectedSeatCount = this.selectedSeats1.filter(
                            (s) => s.PR
                        ).length;

                        if (isVisible && groupToSelect.length) {
                            const firstSeat = groupToSelect[0];
                            this.IconsVisible = true;
                            this.TitleRow = 'Changes On ' + row.RN + '-' + firstSeat.N;
                            this.selectedSeatDetails = firstSeat;
                            this.rowRN = row.RN;
                            this.seatIS = seat.IS;
                            this.seatID = seat.ID;
                            this.seatN = seat.N;
                            this.seatH = seat.H;
                            this.seatIH = seat.IH;
                            this.seatIHS = seat.IHS;
                            this.seatST = seat.ST;
                            this.seatSP = seat.SP;
                            this.seatVIP = seat.VIP;
                            this.seatD = seat.D;
                            this.seatSNA = seat.SNA;
                            this.seatAR = seat.AR;
                        }
                    }

                    // Visual Reset
                    if (seat.H != 0 && !isVisible && seat.ST != 'F') {
                        seat.H = 20;
                    }

                    if (!isVisible && seat.ST != 'F') {
                        seat.W = 20;
                    }

                    this.groupSeats();
                }
            }

        }
    }

    PRSelectedSeatCount: number = 0;

    isSelectedSeat(sectionName: string, seatId: number, row: any): boolean {
        return this.selectedSeats1.some(
            (s) => s.SN == sectionName && s.id == seatId
        );
    }

    top_value: any = 0
    setSeatType(type: string) {
        this.SCREEN_MASTER.LAYOUT_JSON[0].D = type;
    }

    selectedSeatDetails: any = null;
    selectedSeats1: any[] = [];

    getTotalPrice(): number {
        return this.selectedSeats1.reduce((acc, seat) => acc + Number(seat.SP), 0);
    }

    getTaxAndFees(): number {
        return Math.round(this.getTotalPrice() * 0.118); // example: 11.8% tax
    }

    getGrandTotal(): number {
        return this.getTotalPrice() + this.getTaxAndFees();
    }

    openSeatCountModal() {
        const modal = new bootstrap.Modal(document.getElementById('selectSeatCountModal')!);
        modal.show();
    }
    taxesAndFees: number = 49.56;

    // zoomLevel = 100; // Default zoom
    // zoomStep = 4.1; // How much to zoom in/out each click

    zoomIn(): void {
        this.zoomLevel += this.zoomStep;
        this.applyZoom();
    }

    zoomOut(): void {
        this.zoomLevel = Math.max(0.1, this.zoomLevel - this.zoomStep); // prevent negative zoom
        this.applyZoom();
    }

    applyZoom(): void {
        if (!this.stage) return;
        const container = this.stageContainer.nativeElement;
        const stageWidth = this.stage.width();
        const stageHeight = this.stage.height();
        const scale = this.zoomLevel;
        this.stage.scale({ x: scale, y: scale });

        // Re-center after zoom
        this.stage.position({
            x: (container.offsetWidth - stageWidth * scale) / 2,
            y: (container.offsetHeight - stageHeight * scale) / 2,
        });

        this.stage.draw();
    }

    zoomInC(): void {
        this.scale = Math.min(this.scale + this.scaleStep, 3); // Max scale limit
        this.applyManualZoom();
    }

    zoomOutC(): void {
        this.scale = Math.max(this.scale - this.scaleStep, 0.1); // Min scale limit
        this.applyManualZoom();
    }

    applyManualZoom(): void {
        if (!this.stage) return;
        const container = this.stageContainer.nativeElement;
        const stageWidth = this.stage.width();
        const stageHeight = this.stage.height();
        this.stage.scale({ x: this.scale, y: this.scale });
        this.stage.position({
            x: (container.offsetWidth - stageWidth * this.scale) / 2,
            y: (container.offsetHeight - stageHeight * this.scale) / 2,
        });
        this.stage.draw();
    }



    onMouseDown(event: MouseEvent) {
        this.isDragging = true;
        this.startX = event.clientX;
        this.startY = event.clientY;
        this.origX = this.translateX;
        this.origY = this.translateY;
    }

    onMouseMove(event: MouseEvent) {
        if (!this.isDragging) return;
        this.translateX = this.origX + (event.clientX - this.startX);
        this.translateY = this.origY + (event.clientY - this.startY);
    }

    onMouseUp() {
        this.isDragging = false;
    }

    hideTitle: boolean = false;
    gettitle() {
        this.hideTitle = false
        if (this.Hoisting_Type == 'C' && this.activeStep == 3) {
            this.hideTitle = true
        } else {
            return this.currentStepTitle = this.stepTitles[this.activeStep] || 'Event';
        }
    }

    gettax() {
        return +(this.getTotalAmount() * 0.18).toFixed(2);
    }

    selectedSeatCount: any = 0;
    selectedCount: number | null = 2;
    pendingSeatClickData: any = null;

    selectSeatCount(count: number): void {
        if (count > this.CHARTED_AVAILABLE_FOR_BOOKING || (this.selectedmembership?.ID && count > 2)) {

        } else
            this.selectedCount = count;

    }
    selectedSeatModalOpened: boolean = false;

    // selectSeatCount(count: number) {
    // console.log(this.selectedCount,count);
    // if (this.selectedCount != count) {
    // this.selectedSeatCount = count;
    // this.selectedCount = count;

    // this.selectedSeats1 = [];
    // this.selectedSeatsIDs = [];
    // this.selectedSeatsIndex = [];
    // this.PRSelectedSeatCount = 0;
    // if (
    // this.isMultipleTime == false &&
    // this.isMultipleDates == false &&
    // this.isMultipleVenues == false
    // ) {
    // this.getBookingFlagList(this.eventID, this.selectedcategoryId);
    // } else {
    // this.getDataForBooking(this.eventscheduleid);
    // }
    // }
    // }

    confirmSeatCount(): void {
        this.selectedSeatCount = this.selectedCount;
        const modalEl = document.getElementById('selectSeatCountModal')!;
        const modal = bootstrap.Modal.getInstance(modalEl);
        modal?.hide();

        this.selectedSeats1 = [];
        this.selectedSeatsIDs = [];
        this.selectedSeatsIndex = [];
        this.PRSelectedSeatCount = 0;
        // if (
        // this.isMultipleTime == false &&
        // this.isMultipleDates == false &&
        // this.isMultipleVenues == false
        // ) {
        // this.getBookingFlagList(this.eventID, this.selectedcategoryId);
        // } else {
        // this.getDataForBooking(this.eventscheduleid);
        // }
    }

    isLabelShown(row: any, kk: any): boolean {
        for (let k = 0; k < row.ST.length; k++) {
            const seat = row.ST[k];

            if ((k == 0 && seat.IS) || (!seat.IS && (row.ST[k + 1]?.IS))) {
                if (k == kk) {
                    return true;
                } else {
                    return false;
                }
            }
        }
        return false;
    }

    formatToDDMMYYYY(inputDate: any): string {
        let date: Date;

        // If input is DD-MM-YYYY
        if (/^\d{2}-\d{2}-\d{4}$/.test(inputDate)) {
            const [day, month, year] = inputDate.split('-');
            date = new Date(+year, +month - 1, +day); // local date
        }
        // If input is YYYY-MM-DD
        else if (/^\d{4}-\d{2}-\d{2}$/.test(inputDate)) {
            const [year, month, day] = inputDate.split('-');
            date = new Date(+year, +month - 1, +day); // local date
        }
        // Fallback (Date can parse many other formats but may cause issues)
        else {
            date = new Date(inputDate);
        }

        if (isNaN(date.getTime())) {
            return 'Invalid date';
        }

        const dd = String(date.getDate()).padStart(2, '0');
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const yyyy = date.getFullYear();

        return `${yyyy}-${mm}-${dd}`;

        // let date: Date;

        // // Check if input is in DD-MM-YYYY format

        // if (/^\d{2}-\d{2}-\d{4}$/.test(inputDate)) {

        // const [day, month, year] = inputDate.split('-');

        // date = new Date(`${year}-${month}-${day}`);

        // } else {

        // date = new Date(inputDate);

        // }

        // // Handle invalid date

        // if (isNaN(date.getTime())) {

        // return 'Invalid date';

        // }

        // const day = String(date.getDate()).padStart(2, '0');

        // const month = String(date.getMonth() + 1).padStart(2, '0');

        // const year = date.getFullYear();

        // return `${year}-${month}-${day}`;

    }

    getPriceRange(sectionList: any[]): string {
        if (!sectionList || sectionList.length == 0) return 'No price data';

        const prices = sectionList
            .map(item => +item.price)
            .filter(price => !isNaN(price));

        if (prices.length == 0) return 'No valid prices';

        const min = Math.min(...prices);
        const max = Math.max(...prices);

        return min == max
            ? `Price: ₹${min}`
            : `Price starts from ₹${min} to ₹${max}`;
    }

    // showSeatInfo: { seat: any, top: number, left: number } | null = null;
    hoveredSeat: any = null;

    // showSeatCard(el: HTMLElement, seat: any) {
    // const rect = el.getBoundingClientRect();

    // this.showSeatInfo = {
    // seat,
    // top: rect.top + window.scrollY, // important for scroll fix
    // left: rect.left + window.scrollX
    // };
    // }


    user = {
        NAME: '',
        EMAIL: '',
        MOBILE: ''
    };
    addional = {
        NAME: '',
        EMAIL: '',
        MOBILE: ''
    };

    showTaxDetails: boolean = false;
    // Add these properties to your component class
    @ViewChild('captchaRef') captchaRef!: ReCaptcha2Component;
    captchaToken: string | null = null;
    // isSendingOtp: boolean = false;
    // getotpandverify: boolean = false;

    // ============ CAPTCHA Event Handlers ============
    handleCaptchaSuccess(token: string) {
        this.captchaToken = token;
        // console.log('Captcha token:', token);
    }

    handleCaptchaExpire() {
        this.captchaToken = null;
        // console.log('Captcha expired');
    }

    handleCaptchaError(error: any) {
        // console.error('Captcha error', error);
        this.captchaToken = null;
    }

    // @ViewChild('captchaRef3') captchaRef3!: ReCaptcha2Component;
    // captchaToken2: string | null = null;

    // handleCaptchaSuccess2(token: string) {
    //     this.captchaToken2 = token;
    // }

    // handleCaptchaExpire2() {
    //     this.captchaToken2 = null;
    // }

    // handleCaptchaError2(error: any) {
    //     this.captchaToken2 = null;
    //     console.log('captchaRef2', this.captchaRef3);
    //     if (this.captchaRef3) {
    //         this.captchaRef3.resetCaptcha();
    //         this.captchaToken2 = null;
    //     }
    // }

    IS_RESEND: boolean = false;

    onSubmit(form: any) {
        this.isSendingOtp = true;
        this.getotpandverify = true;

        if (!this.IS_RESEND && !this.captchaToken) {
            this.toastr.error(
                'Please complete the CAPTCHA before sending OTP.',
                'Error'
            );
            this.isSendingOtp = false;
            this.getotpandverify = false;
            return;
        }
        const payload: any = {
            TYPE: 'M',
            VALUE: this.user.MOBILE,
            IS_RESEND: this.IS_RESEND,
        };

        if (!this.IS_RESEND) {
            payload.CAPTCHA_RESPONSE = this.captchaToken;
        }

        this.apiService.sendOTPwhilebooking(payload).subscribe({
            next: (successCode: any) => {
                if (successCode.code == '200') {
                    this.toastr.success(
                        'OTP has been sent to you via WhatsApp. Please check your WhatsApp.',
                        'Success'
                    );
                    const modal = new bootstrap.Modal(
                        document.getElementById('forverifyotp')!
                    );
                    modal.show();
                    this.getotpandverify = false;
                    this.startTimer();
                    if (!this.IS_RESEND) {
                        // console.log('captchaRef1', this.captchaRef);
                        if (this.captchaRef) {
                            this.captchaRef.resetCaptcha();
                        }
                        this.captchaToken = null;
                    }
                } else if (successCode.code == '300') {
                    this.toastr.warning(
                        successCode.message ||
                        'Too many OTP requests. Please try again after some time.',
                        'Warning'
                    );

                    this.getotpandverify = false;
                    if (!this.IS_RESEND) {
                        // console.log('captchaRef1', this.captchaRef);
                        if (this.captchaRef) {
                            this.captchaRef.resetCaptcha();
                        }
                        this.captchaToken = null;
                    }
                } else if (successCode.code == '400') {
                    this.toastr.error(
                        successCode.message || 'Invalid CAPTCHA. Please try again.',
                        'Error'
                    );

                    this.getotpandverify = false;
                    if (!this.IS_RESEND) {
                        // console.log('captchaRef1', this.captchaRef);
                        if (this.captchaRef) {
                            this.captchaRef.resetCaptcha();
                        }
                        this.captchaToken = null;
                    }
                } else {
                    this.toastr.error('Failed to send OTP. Please try again.', 'Error');

                    this.getotpandverify = false;
                    if (!this.IS_RESEND) {
                        // console.log('captchaRef1', this.captchaRef);
                        if (this.captchaRef) {
                            this.captchaRef.resetCaptcha();
                        }
                        this.captchaToken = null;
                    }
                }
            },
            error: () => {
                this.toastr.error(
                    'Error in sending OTP. Please try again later.',
                    'Error'
                );
                this.getotpandverify = false;
                if (!this.IS_RESEND) {
                    // console.log('captchaRef1', this.captchaRef);
                    if (this.captchaRef) {
                        this.captchaRef.resetCaptcha();
                    }

                    this.captchaToken = null;
                }
            },
            complete: () => {
                this.isSendingOtp = false;
                this.IS_RESEND = false;
            },
        });
    }

    planisnotforreserve: Boolean = false
    IS_MEMBERR = localStorage.getItem('IS_MEMBER') == "M" ? true : false
    getwithoutloginandlogin() {
        var IS_MEMBER = localStorage.getItem('IS_MEMBER') == "M" ? true : false

        if (localStorage.getItem('memberId')) {
            if (IS_MEMBER && this.PRSelectedSeatCount > 0 && this.Hoisting_Type == 'C' && !this.selectedmembership.ID) {

                return false
            } else {
                if (IS_MEMBER && this.PRSelectedSeatCount > 0 && this.Hoisting_Type == 'C' && this.selectedmembership.ID && !this.selectedmembership.IS_RESERVED_TICKETS) {
                    return false
                } else {
                    return true
                }
            }
        } else {
            if (this.otpverifed) {
                return true;
            } else {
                return false;
            }
        }
    }

    isSendingOtp: boolean = false

    sendOTP(form: NgForm) {
    }

    startTimer() {
        this.remainingTime = 60;
        const interval = setInterval(() => {
            if (this.remainingTime > 0) {
                this.remainingTime--;
            } else {
                clearInterval(interval);
            }
        }, 1000);
    }

    interval2: any;
    startTimer2() {
        if (this.interval2) {
            clearInterval(this.interval2);
            this.interval2 = null;
        }
        if (Number(this.position) > 0 && Number(this.position) <= 20) {
            this.disabledfor5sec = 10;
        } else if (Number(this.position) > 20 && Number(this.position) <= 40) {
            this.disabledfor5sec = 30;
        } else if (Number(this.position) > 40) {
            this.disabledfor5sec = 60;
        }

        this.interval2 = setInterval(() => {
            if (this.disabledfor5sec > 0) {
                this.disabledfor5sec--;
            } else {
                this.referesh();
                clearInterval(this.interval2);
            }
        }, 1000);
    }

    isverifyOTP: boolean = false
    remainingTime: any = 0
    otp: string[] = ['', '', '', '', '', ''];
    otpTouched = false;
    otpSent: boolean = false;

    allowOnlyNumbers(event: KeyboardEvent) {
        const charCode = event.which ? event.which : event.keyCode;
        if (charCode < 48 || charCode > 57) {
            event.preventDefault();
        }
    }

    moveToNext(event: KeyboardEvent, index: number) {
        const inputs = document.getElementsByClassName(
            'otp-input'
        ) as HTMLCollectionOf<HTMLInputElement>;

        if (event.key == 'Backspace') {
            if (!this.otp[index] && index > 0) {
                setTimeout(() => inputs[index - 1]?.focus(), 50);
            }
        } else if (/^[0-9]$/.test(event.key)) {
            if (index < 5) {
                setTimeout(() => inputs[index + 1]?.focus(), 50);
            }
        }
    }
    onChange(_val: string, _index: number) {
        this.otpTouched = true;
    }

    handlePaste(event: ClipboardEvent) {
        event.preventDefault();
        const pastedData = event.clipboardData?.getData('text')?.trim();

        if (pastedData && /^\d{6}$/.test(pastedData)) {
            for (let i = 0; i < 6; i++) {
                this.otp[i] = pastedData[i];
            }

            const inputs = document.getElementsByClassName(
                'otp-input'
            ) as HTMLCollectionOf<HTMLInputElement>;

            setTimeout(() => {
                inputs[5]?.focus();
            }, 50);
        }
    }

    get otpInvalid(): boolean {
        return this.otp.some((d) => d == '') || this.otp.join('').length != 6;
    }

    // VerifyOTP() {
    // this.otpTouched = true;

    // if (this.otpInvalid) {
    // this.toastr.warning('Please enter a valid OTP.', 'Warning');
    // return;
    // }

    // this.isverifyOTP = true;

    // const data = {
    // NAME: this.user.NAME,
    // MOBILE_NO: this.user.MOBILE,
    // EMAIL_ID: this.user.EMAIL,
    // OTP: this.otp.join(''),
    // "TYPE": "M",
    // STATUS: true,
    // IS_MOBILE_VERIFIED: true,
    // IS_REGISTERED: true,
    // CLIENT_ID: 1
    // };

    // this.loadingRecords = true;
    // this.apiService.verifyOTPwhilebooking(data).subscribe({
    // next: (successCode: any) => {
    // if (successCode.code == 200) {
    // this.toastr.success('Otp Verified', 'Success');
    // this.isverifyOTP = false;
    // this.otp = ['', '', '', '', '', ''];
    // this.loadingRecords = false;
    // this.withoutloginmemberid = successCode.memberId
    // this.otpverifed = true
    // const modal2 = document.getElementById('forverifyotp');
    // const bootstrapModal2 = bootstrap.Modal.getInstance(modal2) || new bootstrap.Modal(modal2);
    // bootstrapModal2.hide();
    // }
    // else if (successCode.code == 301) {
    // this.toastr.success('Otp Verified', 'Success');

    // this.isverifyOTP = false;
    // this.otp = ['', '', '', '', '', ''];
    // this.loadingRecords = false;
    // this.withoutloginmemberid = successCode.memberId
    // this.otpverifed = true

    // const modal2 = document.getElementById('forverifyotp');
    // const bootstrapModal2 = bootstrap.Modal.getInstance(modal2) || new bootstrap.Modal(modal2);
    // bootstrapModal2.hide();
    // }
    // else if (successCode.code == 404) {
    // this.isverifyOTP = false;
    // this.toastr.error(
    // successCode.message || 'Invalid OTP for Mobile Number.',
    // 'Error'
    // );
    // } else {
    // this.isverifyOTP = false;
    // this.toastr.error(
    // 'An unexpected error occurred. Please try again.',
    // 'Error'
    // );
    // }
    // },
    // error: (errorResponse: any) => {
    // this.isverifyOTP = false;
    // this.loadingRecords = false;
    // const errorCode = errorResponse?.error?.code;
    // // //console.error('verifyOTP API failed:', errorResponse);

    // if (errorCode == 300) {

    // this.toastr.error(
    // 'Invalid request. Please check the entered details.'
    // );
    // } else {
    // this.toastr.error('Something went wrong. Please try again.');
    // }
    // this.loadingRecords = false;
    // },
    // });
    // }

    loadingRecords: boolean = false
    otpverifed: boolean = false
    withoutloginmemberid: any = ''
    checkforadd: boolean = false
    addinaldataaded: boolean = false
    onSubmit222(form: any) {
        this.getotpandverify = true;
        const payload = {
            ADDITIONAL_MEMBER_MOBILE: this.addional.MOBILE,
            ADDITIONAL_MEMBER_EMAIL: this.addional.EMAIL,
            IS_ADDITIONAL_INFO: true,
            ADDITIONAL_MEMBER_NAME: this.addional.NAME,
            MEMBER_ID: this.memberId,
            CLIENT_ID: 1
        };

        this.apiService.addionalcreate(payload).subscribe({
            next: (successCode: any) => {
                if (successCode.code == '200') {
                    this.addinaldataaded = true

                    this.toastr.success(
                        'Additional Details added successfully.',
                        'Success'
                    );

                    this.getotpandverify = false;

                } else {

                    this.toastr.error('Failed to Additional Details', 'Error');
                }
                this.isSendingOtp = false;
                this.getotpandverify = false;
            },
            error: () => {
                this.getotpandverify = false;
                this.toastr.error(
                    'Error in adding Additional Details. Please try again later.',
                    'Error'
                );
            },
            complete: () => {
                this.isSendingOtp = false;
                this.getotpandverify = false;
            },
        });
    }

    getotpandverify: boolean = false
    selectedcupon: any = [];
    spincuponopen: boolean = false

    showcuponModal() {

        const userID = this.memberId || this.withoutloginmemberid;

        if (!userID) {
            this.toastr.info('Kindly log in or provide your contact details to continue.');
            return;
        } else {
            this.spincuponopen = true
            var dataaa = {
                CATEGORY_ID: this.selectedcategoryId.toString(),
                //EVENT_ID: this.EVENT_SCHEDULE_ID,
                // VENUE_ID: this.selectedVenue.id,
                // VENUE_CITY_ID: this.selectedVenue.CITY_ID,
            }

            this.apiService
                .getApplicableCouponsDATA(dataaa).subscribe(
                    (data: any) => {
                        if (data?.code == 200) {
                            this.cuponslist = data?.data
                            const modalElement = document.getElementById('offerModallllll');
                            if (modalElement) {
                                const modal = new bootstrap.Modal(modalElement);
                                modal.show();
                            }
                            this.spincuponopen = false
                        } else {
                        }
                    },
                    (error: any) => {
                    }
                );
        }
    }


    cuponslist: any = []
    applycode: any = ''
    cuponloading: boolean = false

    applyforcupon() {
        const userID = this.memberId || this.withoutloginmemberid;
        if (!userID) {
            this.toastr.info('Kindly log in or provide your contact details to continue.');
            return;
        }
        var payload: any
        var payloadddddd: any
        this.spincuponopen = true;
        payload =
        {
            // ...this.allpayyload,
            "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
            "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
            SESSION_ID: this.SESSION_ID,
            // "COUPON_ID": this.draftselectedcupon.ID,
            COUPON_CODE: this.applycode,
            MEMBER_ID: this.userID ? this.userID : this.withoutloginmemberid,
            EVENT_DETAIL_ID: this.bookingMeta?.ID,
            VENUE_ID: this.selectedVenue.id,
            EVENT_ID: this.eventID,
            CATEGORY_ID: this.selectedcategoryId,
            CITY_ID: this.selectedVenue.CITY_ID,
            BOOKING_DETAILS: this.allpayyload.TICKETS,
            SEATIDS: this.selectedSeatsIDs.toString(),
            HOSTING_TYPE: this.Hoisting_Type,
        }

        payloadddddd =
        {
            // "COUPON_ID": this.selectedcupon.ID,
            COUPON_CODE: this.applycode,
            MEMBER_ID: this.userID ? this.userID : this.withoutloginmemberid,
            BOOKING_DETAILS: this.allpayyload.TICKETS,
            SEATIDS: this.selectedSeatsIDs.toString(),
            HOSTING_TYPE: this.Hoisting_Type,
        }
        this.onemorecallafterapply(payload)
        // if (this.draftselectedcupon.ID && this.selectedcupon.ID) {

        // this.apiService.removeCouponDATAwithoutcalulation(payloadddddd).subscribe({
        // next: (successCode: any) => {

        // this.onemorecallafterapply(payload)

        // },

        // });
        // } else if (this.draftselectedcupon.ID) {

        // this.onemorecallafterapply(payload)


        // }

    }

    removeCouponDATAwithoutcalulation() {

        if (this.coupanapplies) {
            var payload =
            {
                "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                SESSION_ID: this.SESSION_ID,
                COUPON_CODE: this.applycode,
                MEMBER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                EVENT_DETAIL_ID: this.bookingMeta?.ID,
                VENUE_ID: this.selectedVenue.id,
                EVENT_ID: this.eventID,
                CATEGORY_ID: this.selectedcategoryId,
                CITY_ID: this.selectedVenue.CITY_ID,
                BOOKING_DETAILS: this.allpayyload.TICKETS,
                SEATIDS: this.selectedSeatsIDs.toString(),
                HOSTING_TYPE: this.Hoisting_Type,
            }

            this.apiService.removeCouponDATAwithoutcalulation(payload).subscribe({
                next: (successCode: any) => {

                }
            });
            this.coupanapplies = false
            this.applycode = ''
            this.selectedcupon = []
        }
    }

    coupanapplies: boolean = false
    onemorecallafterapply(payload: any) {
        // var obj = {
        //     "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
        //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
        //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
        //     "LOG_TYPE": "INFO",
        //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
        //     "LOG_TEXT": "User Applied Coupon",
        //     "USER_DATA": JSON.stringify(payload)
        // }

        // this.apiService.actionLogsAdd(obj).subscribe({
        //     next: (data: any) => {
        //     }
        // });
        this.apiService.applyCouponDATA(payload).subscribe({
            next: (successCode: any) => {
                var obj = {
                    "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                    "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                    "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                    "LOG_TYPE": "INFO",
                    "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                    "LOG_TEXT": "Coupon Application Response",
                    "USER_DATA": JSON.stringify({
                        'request': payload,
                        'response': successCode
                    })
                }

                this.apiService.actionLogsAdd(obj).subscribe({
                    next: (data: any) => {
                    }
                });
                if (successCode.code == '200') {
                    // this.selectedcupon = this.draftselectedcupon
                    this.toastr.success(
                        'Coupon applied successfully.',
                        'Success'
                    );
                    // const modal1 = document.getElementById('offerModallllll');
                    // if (modal1) {
                    // const bootstrapModal1 = bootstrap.Modal.getInstance(modal1) || new bootstrap.Modal(modal1);
                    // bootstrapModal1.hide();
                    // }
                    this.paymentdata = successCode;
                    this.paymentdata.finalAmountwords = this.commonFunction.amountInWords(this.paymentdata.finalAmount);
                    this.spincuponopen = false;
                    this.coupanapplies = true
                    // this.applycode = ''
                } else if (successCode.code == 300 || successCode.code == 301 || successCode.code == 302 || successCode.code == 311 || successCode.code == 310 || successCode.code == 404) {
                    this.toastr.info(
                        successCode.message,
                        'Info'
                    );
                    this.spincuponopen = false;
                    this.coupanapplies = false

                }
                else if (successCode?.code == 405) {
                    this.iscancelled = true;
                    const modal = new bootstrap.Modal(document.getElementById('selectSeatCountModalformodelll')!);
                    modal.show();
                    this.spincuponopen = false;
                    this.coupanapplies = false
                }
                else {
                    this.spincuponopen = false;
                    this.coupanapplies = false
                    this.toastr.error('Failed to Apply Coupon. Please try again.', 'Error');
                    // const modal1 = document.getElementById('offerModallllll');
                    // if (modal1) {
                    // const bootstrapModal1 = bootstrap.Modal.getInstance(modal1) || new bootstrap.Modal(modal1);
                    // bootstrapModal1.hide();
                    // }
                }

            },
            error: (err) => {
                this.spincuponopen = false;
                this.coupanapplies = false
                // console.log(err)
                if (err.error.code == 300 || err.error.code == 301 || err.error.code == 302 || err.error.code == 311 || err.error.code == 310 || err.error.code == 404) {
                    this.toastr.info(
                        err.error.message,
                        ''
                    );
                } else
                    this.toastr.error(
                        'Something went wrong. Please try again later.',
                        'Error'
                    );
            },
            complete: () => {
                this.isSendingOtp = false;
            },
        });
    }


    invertTransform(transform: string): string {
        // Match 'rotate(12.5deg)' or 'rotate(-12.5deg)'
        const rotateMatch = transform.match(/rotate\((-?\d+(\.\d+)?)deg\)/);
        let rotatePart = '';
        let offsetPx = 0;

        if (rotateMatch && rotateMatch[1]) {
            const angle = parseFloat(rotateMatch[1]);
            const inverse = -angle;
            rotatePart = `rotate(${inverse}deg)`;

            // Calculate offset based on angle sign
            // You can tweak this logic/scale for better accuracy
            const maxOffset = 8; // max offset in px
            offsetPx = angle > 0 ? -maxOffset : (angle < 0 ? maxOffset : 0);
        }
        // Adjust translateX using calc with px offset
        var v = -50 - offsetPx
        const translatePart = `translateX(${v}%)`;
        return `${translatePart} ${rotatePart}`.trim();
    }

    removeapplycupon(dataaaa: any) {
    }

    // getSeatTooltip(Section: any, row: any, seat: any): string {
    // return seat.PR == 1 ? `
    // <div class='tooltip-content'>
    // <div><strong> ${Section} </strong></div>
    // <div><strong>${row}${seat.N}</strong></div>
    // <div><strong> ₹${seat.SP} </strong></div>
    // <div >Members-Only</div>
    // </div>`: `<div class='tooltip-content'>
    // <div><strong> ${Section} </strong></div>
    // <div><strong>${row}${seat.N}</strong></div>
    // <div><strong> ₹${seat.SP} </strong></div>
    // </div>`;
    // }

    getSeatTooltip(section: any, row: any, seat: any): string {
        let status = '';
        let iconClass = '';
        let colorClass = '';

        switch (seat.IB) {
            // case 'B':
            //     // status = 'Booked';
            //     status = 'Not Available';
            //     iconClass = 'bi-x-circle-fill';
            //     colorClass = 'text-danger';
            //     break;
            case 'P':
                status = 'In Progress';
                iconClass = 'bi-exclamation-circle-fill';
                colorClass = 'text-warning';
                break;
            case 'A':
                status = 'Available';
                iconClass = 'bi-check-circle-fill';
                colorClass = 'text-success';
                break;
            default:
                status = 'Unknown';
                iconClass = 'bi-question-circle-fill';
                colorClass = 'text-secondary';
        }
        const icon = seat.SNA == 1 || seat.IB == 'B' ? `<i class="bi bi-x-circle"></i>` : `<i class="bi ${iconClass} ${colorClass}"></i>`;
        return `
<div class='seat-tooltip'>
<div class='tooltip-seat-number'>${row}-${seat.N}</div>
${seat.SV > 1 ? `<div class='tooltip-seat-number'>${seat.SV} persons</div>` : ''}
<div class="border-bottom border-light"></div>
<div class='tooltip-section'>${section}</div>
<div class="border-bottom border-light"></div>
<div class='tooltip-section'></div>
<div class='tooltip-price'>${seat.SG != 'null' && seat.SG != null && seat.SG != 'undefined' && seat.SG != undefined ? seat.SG + ' -' : ''} ${seat.SNA == 1 || seat.IB == 'B' ? '' : ' ₹' + seat.SP}</div>
${seat.PR == 1
                ? '<div class="tooltip-members-only">Members-Only</div>'
                : ''
            }
<div class='tooltip-status-line'>
${icon}
<span>${seat.SNA == 1 || seat.IB == 'B' ? 'Not Available' : status}</span>
</div>
</div>`;
    }

    getFormattedCountdown(): string {
        const minutes = Math.floor(this.countdown / 60);
        const seconds = this.countdown % 60;
        return `${this.pad(minutes)}:${this.pad(seconds)}`;
    }

    pad(num: number): string {
        return num < 10 ? '0' + num : num.toString();
    }

    clearcupon(event: any) {
        var payload: any
        if (this.coupanapplies) {
            this.spincuponopen = true
            payload =
            {
                // ...this.allpayyload,
                // "COUPON_ID": this.selectedcupon.ID,
                COUPON_CODE: this.applycode,
                MEMBER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                EVENT_DETAIL_ID: this.bookingMeta?.ID,
                // VENUE_ID: this.selectedVenue.id,
                // EVENT_ID: this.eventID,
                SESSION_ID: this.SESSION_ID,
                "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                // CATEGORY_ID: this.selectedcategoryId,
                // CITY_ID: this.selectedVenue.CITY_ID
                CART_ID: null,
                "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                BOOKING_DETAILS: this.allpayyload.TICKETS,
                SEATIDS: this.selectedSeatsIDs.toString(),
                HOSTING_TYPE: this.Hoisting_Type,
            }
            // payload =
            // {
            //     // ...this.allpayyload,
            //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
            //     "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
            //     SESSION_ID: this.SESSION_ID,
            //     // "COUPON_ID": this.draftselectedcupon.ID,
            //     COUPON_CODE: this.applycode,
            //     MEMBER_ID: this.userID ? this.userID : this.withoutloginmemberid,
            //     EVENT_DETAIL_ID: this.bookingMeta?.ID,
            //     VENUE_ID: this.selectedVenue.id,
            //     EVENT_ID: this.eventID,
            //     CATEGORY_ID: this.selectedcategoryId,
            //     CITY_ID: this.selectedVenue.CITY_ID
            // }

            if (event) {
                this.spincuponopen = true;
            } else {
                this.cuponloading = true;
            }
            // var obj = {
            //     "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
            //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "LOG_TYPE": "INFO",
            //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
            //     "LOG_TEXT": "User Remove Coupon",
            //     "USER_DATA": JSON.stringify(payload)
            // }

            // this.apiService.actionLogsAdd(obj).subscribe({
            //     next: (data: any) => {
            //     }
            // });
            this.apiService.removeCouponDATA(payload).subscribe({
                next: (successCode: any) => {
                    var obj = {
                        "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                        "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        "LOG_TYPE": "INFO",
                        "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                        "LOG_TEXT": "Remove Coupon Response",
                        "USER_DATA": JSON.stringify({
                            'request': payload,
                            'response': successCode
                        })
                    }

                    this.apiService.actionLogsAdd(obj).subscribe({
                        next: (data: any) => {
                        }
                    });
                    if (successCode.code == '200') {

                        this.applycode = ''
                        this.toastr.success(
                            'Coupon removed successfully.',
                            'Success'
                        );
                        const modal1 = document.getElementById('offerModallllll');
                        this.paymentdata = successCode;
                        this.paymentdata.finalAmountwords = this.commonFunction.amountInWords(this.paymentdata.finalAmount);
                        this.cuponloading = false;
                        this.coupanapplies = false;
                        this.spincuponopen = false;

                    } else {
                        this.cuponloading = false;
                        this.spincuponopen = false;
                        this.toastr.error('Failed to remove coupon. Please try again.', 'Error');

                    }

                },
                error: () => {
                    this.cuponloading = false;
                    this.spincuponopen = false;
                    this.toastr.error(
                        'Error in remove coupon. Please try again later.',
                        'Error'
                    );
                },
                complete: () => {
                    this.cuponloading = false;
                    this.spincuponopen = false;
                },
            });
        }
    }

    removecutponnn() {
        var payload: any
        if (this.coupanapplies) {
            // payload =
            // {
            //     // "COUPON_ID": this.selectedcupon.ID,
            //     COUPON_CODE: this.applycode,
            //     MEMBER_ID: this.userID ? this.userID : this.withoutloginmemberid,
            // }
            payload =
            {
                // ...this.allpayyload,
                // "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                // "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                // SESSION_ID: this.SESSION_ID,
                // "COUPON_ID": this.draftselectedcupon.ID,
                COUPON_CODE: this.applycode,
                MEMBER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                EVENT_DETAIL_ID: this.bookingMeta?.ID,
                // VENUE_ID: this.selectedVenue.id,
                // EVENT_ID: this.eventID,
                // CATEGORY_ID: this.selectedcategoryId,
                // CITY_ID: this.selectedVenue.CITY_ID,


                SESSION_ID: this.SESSION_ID,
                "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                CART_ID: null,
                "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                BOOKING_DETAILS: this.allpayyload.TICKETS,
                SEATIDS: this.selectedSeatsIDs.toString(),
                HOSTING_TYPE: this.Hoisting_Type,
            }
            // var obj = {
            //     "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
            //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "LOG_TYPE": "INFO",
            //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
            //     "LOG_TEXT": "Auto Remove Coupon",
            //     "USER_DATA": JSON.stringify(payload)
            // }

            // this.apiService.actionLogsAdd(obj).subscribe({
            //     next: (data: any) => {
            //     }
            // });
            this.apiService.removeCouponDATA(payload).subscribe({
                next: (successCode: any) => {
                    var obj = {
                        "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                        "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        "LOG_TYPE": "INFO",
                        "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                        "LOG_TEXT": "Auto Remove Coupon Response",
                        "USER_DATA": JSON.stringify({
                            'request': payload,
                            'response': successCode
                        })
                    }

                    this.apiService.actionLogsAdd(obj).subscribe({
                        next: (data: any) => {
                        }
                    });
                    this.coupanapplies = false
                    this.applycode = ''
                    if (successCode.code == '200') {
                        this.selectedcupon = []
                        this.coupanapplies = false
                        const modal1 = document.getElementById('offerModallllll');
                        if (modal1) {
                            const bootstrapModal1 = bootstrap.Modal.getInstance(modal1) || new bootstrap.Modal(modal1);
                            bootstrapModal1.hide();
                        }
                    }
                },

            });
        } else {
            this.coupanapplies = false
            this.applycode = ''
            this.selectedcupon = []
        }
    }

    membershiploading = false
    draftselectedcupon: any = []
    selctdraftcuponselect(dataaaa: any) {
        this.draftselectedcupon = dataaaa
    }

    searchmembersearch: any = ''
    draftselectedmember: any = []
    selctdraftmembershipselect(dataaaa: any) {
        this.draftselectedmember = dataaaa
    }

    selectedmembership: any = []
    removemembership() {
        var payload: any
        var memberrrrrrid = this.userID ? this.userID : this.withoutloginmemberid
        if ((this.Hoisting_Type == 'U' || this.Hoisting_Type == 'S') && memberrrrrrid) {
            this.loadBookingFlag = true

            payload =
            {
                ...this.allpayyload,
                IS_PLAN_USED: !!this.selectedmembership?.ID,
                "PLAN_ID": this.selectedmembership.ID != undefined && this.selectedmembership.ID != '' ? this.selectedmembership.ID : null,
                USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                EVENT_DETAIL_ID: this.bookingMeta?.ID,
                VENUE_ID: this.selectedVenue?.id,
                EVENT_ID: this.eventID,
                CATEGORY_ID: this.selectedcategoryId,
                CITY_ID: this.selectedVenue?.CITY_ID,
                USER_RESERVED_TICKET_COUNT: this.USER_RESERVED_TICKET_COUNT,
                IS_RESERVED_TICKETS: this.draftselectedmember?.IS_RESERVED_TICKETS,
                PLAN_NAME: this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != '' ? this.selectedmembership?.NAME : '',

            }

            // var obj = {
            //     "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
            //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "LOG_TYPE": "INFO",
            //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
            //     "LOG_TEXT": "Remove Membership",
            //     "USER_DATA": JSON.stringify(payload)
            // }

            // this.apiService.actionLogsAdd(obj).subscribe({
            //     next: (data: any) => {
            //     }
            // });
            this.apiService.removememberDATAwithoutcalulationopenapi(payload).subscribe({
                next: (successCode: any) => {
                    var obj = {
                        "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                        "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        "LOG_TYPE": "INFO",
                        "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                        "LOG_TEXT": "Remove Membership Response",
                        "USER_DATA": JSON.stringify({
                            'request': payload,
                            'response': successCode
                        })
                    }

                    this.apiService.actionLogsAdd(obj).subscribe({
                        next: (data: any) => {
                        }
                    });
                    if (successCode.code == '200') {
                        this.loadBookingFlag = false
                        this.selectedmembership = []
                        this.draftselectedmember = []

                        if (this.Hoisting_Type == 'U') {
                            const filteredSeats = JSON.parse(
                                successCode.data?.SEAT_LAYOUT_JSON || this.bookingMeta?.SEAT_LAYOUT_JSON
                            );
                            const seatData = filteredSeats.filter((item: any) =>
                                (item.IS_DELETE == 1 || item.IS_DELETE == true) ||
                                    (item.IS_WEB_HIDE == 1 || item.IS_WEB_HIDE == true)
                                    ? false
                                    : true
                            );
                            seatData.sort((a: any, b: any) => Number(a.SEAT_PRICE) - Number(b.SEAT_PRICE));
                            this.tickets = seatData.map((seat: any) => ({
                                id: seat._id,
                                NAME: seat.SEAT_TYPE_NAME,
                                PRICE: Number(seat.SEAT_PRICE),
                                QTY: 0,
                                CAPACITY: Number(seat.CAPACITY || 0),
                                BOOKED: 0,
                                AVAILABLE: Number(seat.AVAILABLE_SEATS || 0) - Number(seat.TOTAL_BOOKED || 0),
                                PLAN_SEATS: Number(seat.PLAN_SEATS || 0) - Number(seat.PLAN_BOOKED || 0),
                                REGULAR_SEATS: Number(seat.REGULAR_SEATS || 0) - Number(seat.REGULAR_BOOKED || 0),
                                MAX_TICKETS: Number(seat.MAX_TICKETS || 0),
                                BOOKING_FEE: Number(seat.BOOKING_FEE || 0),
                                BOOKING_FEE_TYPE: seat.BOOKING_FEE_TYPE,
                                TOTAL_BOOKED: Number(seat.TOTAL_BOOKED || 0),
                                REGULAR_BOOKED: Number(seat.REGULAR_BOOKED || 0),
                                PLAN_BOOKED: Number(seat.PLAN_BOOKED || 0),
                                PERCENT_SOLD: (Number(seat.AVAILABLE_SEATS || 0) > 0
                                    ? ((Number(seat.TOTAL_BOOKED || 0) / Number(seat.AVAILABLE_SEATS || 0)) * 100).toFixed(2)
                                    : "0.00"),

                                AVAILABLE_SEATS: Number(seat.AVAILABLE_SEATS || 0),
                            }));
                        } else if (this.Hoisting_Type == 'S') {
                            const seatJson = JSON.parse(successCode.data?.SEAT_LAYOUT_JSON || this.seatJsonData);
                            this.seatJsonData = seatJson

                            this.changeDetectorRef.detectChanges();
                            // Wait for the browser to render DOM before accessing native element
                            setTimeout(() => {
                                requestAnimationFrame(() => {
                                    this.commonseatdata(seatJson);
                                });
                            });
                        }
                    }
                },
                error: () => {
                    this.loadBookingFlag = false
                    if (this.seatJsonData) {
                        setTimeout(() => {
                            requestAnimationFrame(() => {
                                this.commonseatdata(this.seatJsonData);
                            });
                        });
                    }
                }

            });
        } else {
            this.selectedmembership = []
            this.draftselectedmember = []
        }
    }
    clearmembership(event: any) {


        var payload: any
        if (this.selectedmembership?.ID) {
            payload =
            {
                ...this.allpayyload,
                "PLAN_ID": this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != '' ? this.selectedmembership.ID : null,
                USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                EVENT_DETAIL_ID: this.bookingMeta?.ID,
                VENUE_ID: this.selectedVenue.id,
                EVENT_ID: this.eventID,
                CATEGORY_ID: this.selectedcategoryId,
                CITY_ID: this.selectedVenue.CITY_ID,
                USER_RESERVED_TICKET_COUNT: this.USER_RESERVED_TICKET_COUNT,
                IS_RESERVED_TICKETS: this.draftselectedmember?.IS_RESERVED_TICKETS,
                PLAN_NAME: this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != '' ? this.selectedmembership?.NAME : '',
            }
            if (event) {
                this.spinmembership = true;
            } else {
                this.cuponloading = true;

            }

            // var obj = {
            //     "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
            //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "LOG_TYPE": "INFO",
            //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
            //     "LOG_TEXT": "Remove Membership",
            //     "USER_DATA": JSON.stringify(payload)
            // }

            // this.apiService.actionLogsAdd(obj).subscribe({
            //     next: (data: any) => {
            //     }
            // });


            this.apiService.removemembershipDATA(payload).subscribe({
                next: (successCode: any) => {
                    var obj = {
                        "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                        "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        "LOG_TYPE": "INFO",
                        "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                        "LOG_TEXT": "Remove Membership Response",
                        "USER_DATA": JSON.stringify({
                            'request': payload,
                            'response': successCode
                        })
                    }

                    this.apiService.actionLogsAdd(obj).subscribe({
                        next: (data: any) => {
                        }
                    });
                    if (successCode.code == '200') {

                        this.selectedmembership = []
                        this.draftselectedmember = []
                        this.toastr.success(
                            'Membership removed successfully.',
                            'Success'
                        );
                        // const modal1 = document.getElementById('offerModal');
                        this.paymentdata = successCode;
                        this.paymentdata.finalAmountwords = this.commonFunction.amountInWords(this.paymentdata.finalAmount);
                        this.spinmembership = false;
                        this.cuponloading = false;

                    } else {
                        this.membershiploading = false;
                        this.cuponloading = false;
                        this.toastr.error('Failed to Apply Membership. Please try again.', 'Error');

                    }

                },
                error: () => {
                    this.spinmembership = false;
                    this.cuponloading = false;
                    this.toastr.error(
                        'Error in Apply Membership. Please try again later.',
                        'Error'
                    );
                },
                complete: () => {
                    this.spinmembership = false;
                    this.cuponloading = false;
                },
            });


        }
    }
    // applyformembership() {
    // var payload: any
    // var payloadddddd: any
    // this.cuponloading = true;
    // var payabledataaa: any = this.allpayyload

    // if (this.Hoisting_Type == 'C') {

    // const seatGroups = new Map<string, any>();
    // var selectedSeats11111 = this.selectedSeats1
    // selectedSeats11111.forEach(seat => {
    // const key = `${seat.SN}_${seat.SP}`;

    // const seatEntry = {
    // seat: `${seat.RN}${seat.N}`,
    // price: Number(seat.SP),
    // booking_fee: this.paymentdata.bookingFeeRate,
    // is_reserved: seat.PR
    // };

    // if (!seatGroups.has(key)) {
    // seatGroups.set(key, {
    // event: seat.SN,
    // price: Number(seat.SP),
    // booked: 1,
    // seats: [seatEntry],
    // });
    // } else {
    // const group = seatGroups.get(key);
    // group.booked += 1;
    // group.seats.push(seatEntry);
    // }
    // });

    // var seatGroupsArray = Array.from(seatGroups.values());

    // const bookingPayload = seatGroupsArray.map(
    // (item: any) => {
    // return {
    // SEAT_NUMBERS: item.seats,
    // TYPE: item.event,
    // QUANTITY: item.booked,
    // "is_reserved": item.is_reserved
    // };
    // }
    // );



    // payabledataaa.TICKETS = bookingPayload


    // }
    // payload =
    // {
    // ...payabledataaa,
    // "PLAN_ID": this.draftselectedmember?.ID != undefined && this.draftselectedmember?.ID != '' ? this.draftselectedmember.ID : null,
    // USER_ID: this.userID,
    // EVENT_DETAIL_ID: this.bookingMeta?.ID,
    // VENUE_ID: this.selectedVenue.id,
    // EVENT_ID: this.eventID,
    // CATEGORY_ID: this.selectedcategoryId,
    // CITY_ID: this.selectedVenue.CITY_ID,
    // USER_RESERVED_TICKET_COUNT: this.USER_RESERVED_TICKET_COUNT,
    // IS_RESERVED_TICKETS: this.draftselectedmember?.IS_RESERVED_TICKETS,



    // }


    // payloadddddd =
    // {
    // "PLAN_ID": this.selectedmembership?.ID != undefined && this.selectedmembership?.ID != '' ? this.selectedmembership.ID : null,
    // USER_ID: this.userID ? this.userID : this.withoutloginmemberid,
    // TICKETS: payabledataaa?.TICKETS,
    // EVENT_DETAIL_ID: this.bookingMeta?.ID,
    // HOISTING_TYPE: this.Hoisting_Type

    // }
    // if (this.draftselectedmember.ID && this.selectedmembership.ID) {

    // this.apiService.removememberDATAwithoutcalulation(payloadddddd).subscribe({
    // next: (successCode: any) => {

    // this.onemorecallafterapplyformembership(payload)

    // },

    // });
    // } else if (this.draftselectedmember.ID) {

    // this.onemorecallafterapplyformembership(payload)

    // }
    // }


    // onemorecallafterapplyformembership(payload: any) {
    // this.apiService.applymembershipDATA(payload).subscribe({
    // next: (successCode: any) => {
    // if (successCode.code == '200') {

    // this.selectedmembership = this.draftselectedmember
    // this.draftselectedmember = []
    // this.toastr.success(
    // 'Membership applied successfully.',
    // 'Success'
    // );
    // const modal1 = document.getElementById('offerModal');
    // if (modal1) {
    // const bootstrapModal1 = bootstrap.Modal.getInstance(modal1) || new bootstrap.Modal(modal1);
    // bootstrapModal1.hide();
    // }
    // this.paymentdata = successCode;
    // this.paymentdata.finalAmountwords = this.commonFunction.amountInWords(this.paymentdata.finalAmount);
    // this.cuponloading = false;
    // // this.applycode = ''
    // } else if (successCode.code == '302' || successCode.code == '400') {
    // this.cuponloading = false;
    // this.draftselectedmember = []
    // this.selectedmembership = []
    // this.toastr.error(successCode.message, 'Info');
    // // const modal1 = document.getElementById('offerModal');
    // // if (modal1) {
    // // const bootstrapModal1 = bootstrap.Modal.getInstance(modal1) || new bootstrap.Modal(modal1);
    // // bootstrapModal1.hide();
    // // }

    // } else {
    // this.cuponloading = false;
    // this.draftselectedmember = []
    // this.selectedmembership = []
    // this.toastr.error('Failed to Apply Membership. Please try again.', 'Error');
    // }

    // },
    // error: () => {
    // this.cuponloading = false;
    // this.draftselectedmember = []
    // this.selectedmembership = []
    // this.toastr.error(
    // 'Error in Apply Membership. Please try again later.',
    // 'Error'
    // );
    // },
    // complete: () => {
    // this.cuponloading = false;
    // this.isSendingOtp = false;
    // },
    // });
    // }
    spinmembership: boolean = false
    membershiplist: any = []
    showmembershipModal() {

        const userID = this.memberId;

        if (!userID) {
            this.toastr.info('Please Login First ');
            return;
        } else {
            this.spinmembership = true
            var dataaa = {
                CATEGORY_ID: this.selectedcategoryId.toString(),
                EVENT_ID: this.EVENT_SCHEDULE_ID,
                VENUE_ID: this.selectedVenue.id ? this.selectedVenue.id : 0,
                CITY_ID: this.selectedVenue.CITY_ID ? this.selectedVenue.CITY_ID : 0,
                USER_ID: this.memberId,
            }

            this.apiService
                .getApplicableMembershipDATA(dataaa

                )
                .subscribe(
                    (data: any) => {
                        if (data?.code == 200) {
                            this.membershiplist = data?.data
                            //
                            const modalElement = document.getElementById('offerModal');
                            if (modalElement) {
                                const modal = new bootstrap.Modal(modalElement);
                                modal.show();

                            }

                            this.spinmembership = false

                        } else {

                        }

                    },
                    (error: any) => {
                        //console.error('Error fetching theaters:', error);

                    }
                );

        }


    }

    // Add this method to component:
    trackBySection(index: number, item: any) {
        return item.key;
    }


    seatsLoaded = false;
    parseLayoutInWorker(seatLayoutString: string) {
        if (typeof Worker != 'undefined') {

            const worker = new Worker(new URL('../../seat-parser.worker', import.meta.url), { type: 'module' });


            worker.onmessage = ({ data }) => {
                if (data.error) {
                    //
                    return;
                }

                this.SCREEN_MASTER.LAYOUT_JSON = data.layout;
                this.seatsLoaded = true; // signal to render
            };

            worker.onerror = (err) => {

                //
            };


            this.seatsLoaded = false; // show loader
            worker.postMessage(seatLayoutString); // send stringified layout
        } else {
            // fallback (older browsers)

            this.SCREEN_MASTER.LAYOUT_JSON = JSON.parse(seatLayoutString);
            this.seatsLoaded = true;
        }
    }
    goback() {
        this.router.navigate(['/home']).then(() =>
            window.location.reload()
        );

    }

    loadingforprint: boolean = false

    printTicket(filenameee: any) {
        this.loadingforprint = true
        setTimeout(() => {
            this.loadingforprint = false
            window.open(this.apiService.retriveimgUrl + 'tickets/' + this.BOOKING_PDF, '_blank');

        }, 3000)
    }

    releasetticket() {
        var payload: any;
        const tempid= localStorage.getItem('deviceId');
        if (
            (this.selectedSeats1 && this.Hoisting_Type == 'U') ||
            (this.Hoisting_Type == 'C' && this.selectedSeatsIndex.length > 0)
        ) {
            this.loadBookingFlag = true;

            payload = {
                SEAT_NUMBERS: this.allpayyload?.SEAT_NUMBERS,
                HOSTING_TYPE: this.Hoisting_Type,
                RESERVATION_MODE: this.selectedVenue.RESERVATION_MODE,
                EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                TEMP_UNIQUE_ID: tempid,
                SESSION_ID: this.SESSION_ID,
                IS_PLAN_USED: !!this.selectedmembership?.ID,
                BENEFIT_APPLY: this.BENEFIT_APPLY,
                TEMP_HOLD_ID: this.TEMP_HOLD_ID,
                PLAN_ID:
                    this.selectedmembership?.ID != undefined &&
                        this.selectedmembership?.ID != ''
                        ? this.selectedmembership.ID
                        : null,
                MEMBER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                ...this.allpayyload,
            };

            // var obj = {
            //     "TEMP_UNIQUE_ID": tempid,
            //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "LOG_TYPE": "INFO",
            //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
            //     "LOG_TEXT": "Seat Release",
            //     "USER_DATA": JSON.stringify(payload)
            // }

            // this.apiService.actionLogsAdd(obj).subscribe({
            //     next: (data: any) => {
            //     }
            // });

            this.apiService.releaseSeat(payload).subscribe({
                next: (successCode: any) => {
                    var res = Object.assign({}, successCode);
                    if (this.Hoisting_Type == 'C') {
                        res.data = {}
                    }
                    var obj = {
                        "TEMP_UNIQUE_ID": tempid,
                        "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        "LOG_TYPE": "INFO",
                        "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                        "LOG_TEXT": "Seat Release Response",
                        "USER_DATA": JSON.stringify({
                            'request': payload,
                            'response': res
                        })
                    }

                    this.apiService.actionLogsAdd(obj).subscribe({
                        next: (data: any) => {
                        }
                    });
                    this.loadBookingFlag = false;
                    if (successCode.code == '200') {
                        this.selectedSeatsIndex = [];
                        this.selectedSeatsIDs = [];
                        this.selectedSeats1 = [];
                        this.selectedmembership = [];
                        this.draftselectedmember = [];
                        if (this.Hoisting_Type == 'U') {
                            const filteredSeats = JSON.parse(
                                successCode.data ||
                                this.bookingMeta?.SEAT_LAYOUT_JSON
                            );
                            const seatData = filteredSeats.filter((item: any) =>
                                (item.IS_DELETE == 1 || item.IS_DELETE == true) ||
                                    (item.IS_WEB_HIDE == 1 || item.IS_WEB_HIDE == true)
                                    ? false
                                    : true
                            );
                            seatData.sort((a: any, b: any) => Number(a.SEAT_PRICE) - Number(b.SEAT_PRICE));
                            this.tickets = seatData.map((seat: any) => ({
                                id: seat._id,
                                NAME: seat.SEAT_TYPE_NAME,
                                PRICE: Number(seat.SEAT_PRICE),
                                QTY: 0,
                                CAPACITY: Number(seat.CAPACITY || 0),
                                BOOKED: 0,
                                AVAILABLE:
                                    Number(seat.AVAILABLE_SEATS || 0) -
                                    Number(seat.TOTAL_BOOKED || 0),
                                PLAN_SEATS:
                                    Number(seat.PLAN_SEATS || 0) - Number(seat.PLAN_BOOKED || 0),
                                REGULAR_SEATS:
                                    Number(seat.REGULAR_SEATS || 0) -
                                    Number(seat.REGULAR_BOOKED || 0),
                                MAX_TICKETS: Number(seat.MAX_TICKETS || 0),
                                BOOKING_FEE: Number(seat.BOOKING_FEE || 0),
                                BOOKING_FEE_TYPE: seat.BOOKING_FEE_TYPE,
                                TOTAL_BOOKED: Number(seat.TOTAL_BOOKED || 0),
                                REGULAR_BOOKED: Number(seat.REGULAR_BOOKED || 0),
                                PLAN_BOOKED: Number(seat.PLAN_BOOKED || 0),
                                PERCENT_SOLD:
                                    Number(seat.AVAILABLE_SEATS || 0) > 0
                                        ? (
                                            (Number(seat.TOTAL_BOOKED || 0) /
                                                Number(seat.AVAILABLE_SEATS || 0)) *
                                            100
                                        ).toFixed(2)
                                        : '0.00',

                                AVAILABLE_SEATS: Number(seat.AVAILABLE_SEATS || 0),
                                PLAN_SEATSss:
                                    Number(seat.PLAN_SEATS || 0) - Number(seat.PLAN_BOOKED || 0),
                                REGULAR_SEATSss:
                                    Number(seat.REGULAR_SEATS || 0) -
                                    Number(seat.REGULAR_BOOKED || 0),
                                reveredselectedseat: 0,
                            }));
                            this.dummytickets = JSON.parse(JSON.stringify(this.tickets));
                        } else if (this.Hoisting_Type == 'C') {
                            this.SCREEN_MASTER.LAYOUT_JSON =
                                this.convertWebsiteJsonToAdminFormat(successCode.data) ||
                                this.dummylayoutforcharted;

                            if (
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SW == undefined ||
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SW == null
                            ) {
                                this.SCREEN_MASTER.LAYOUT_JSON[0].SW = 200;
                            }

                            if (
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SL == undefined ||
                                this.SCREEN_MASTER.LAYOUT_JSON[0]?.SL == null
                            ) {
                                this.SCREEN_MASTER.LAYOUT_JSON[0].SL = this.maxWidth / 2 - 100;
                            }

                            this.dummylayoutforcharted = [...this.SCREEN_MASTER.LAYOUT_JSON];
                            this.getSectionData();
                            // console.log( this.SCREEN_MASTER.LAYOUT_JSON,'released');
                        } else {
                            this.SCREEN_MASTER.LAYOUT_JSON = successCode.data
                                ? JSON.parse(successCode.data)
                                : this.dummylayoutforcharted;
                        }
                        this.loadBookingFlag = false;
                    }
                },
                error: () => {
                    this.loadBookingFlag = false;
                    this.selectedSeatsIndex = [];
                    this.selectedSeatsIDs = [];
                    this.selectedSeats1 = [];
                    this.selectedmembership = [];
                    this.draftselectedmember = [];
                    this.SCREEN_MASTER.LAYOUT_JSON = this.dummylayoutforcharted;
                },
            });
        }
    }
    seatReleaseWithoutJson() {
        const tempid= localStorage.getItem('deviceId');
        var payload: any;
        if (
            (this.selectedSeats1 && this.Hoisting_Type == 'U') ||
            (this.Hoisting_Type == 'C' && this.selectedSeatsIndex.length > 0)
        ) {
            this.loadBookingFlag = true;

            payload = {
                SEAT_NUMBERS: this.allpayyload?.SEAT_NUMBERS,
                HOSTING_TYPE: this.Hoisting_Type,
                RESERVATION_MODE: this.selectedVenue.RESERVATION_MODE,
                EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                TEMP_UNIQUE_ID: tempid,
                SESSION_ID: this.SESSION_ID,
                IS_PLAN_USED: !!this.selectedmembership?.ID,
                BENEFIT_APPLY: this.BENEFIT_APPLY,
                TEMP_HOLD_ID: this.TEMP_HOLD_ID,
                PLAN_ID:
                    this.selectedmembership?.ID != undefined &&
                        this.selectedmembership?.ID != ''
                        ? this.selectedmembership.ID
                        : null,
                MEMBER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                ...this.allpayyload,
            };

            // var obj = {
            //     "TEMP_UNIQUE_ID": tempid,
            //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "LOG_TYPE": "INFO",
            //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
            //     "LOG_TEXT": "Seat Release on cancelled",
            //     "USER_DATA": JSON.stringify(payload)
            // }

            // this.apiService.actionLogsAdd(obj).subscribe({
            //     next: (data: any) => {
            //     }
            // });

            this.apiService.seatReleaseWithoutJson(payload).subscribe({
                next: (successCode: any) => {
                    var res = Object.assign({}, successCode);
                    if (this.Hoisting_Type == 'C') {
                        res.data = {}
                    }
                    var obj = {
                        "TEMP_UNIQUE_ID": tempid,
                        "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                        "LOG_TYPE": "INFO",
                        "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                        "LOG_TEXT": "Seat Release Response On cancelled",
                        "USER_DATA": JSON.stringify({
                            'request': payload,
                            'response': res
                        })
                    }

                    this.apiService.actionLogsAdd(obj).subscribe({
                        next: (data: any) => {
                        }
                    });
                    this.loadBookingFlag = false;
                    if (successCode.code == '200') {
                        this.selectedSeatsIndex = [];
                        this.selectedSeatsIDs = [];
                        this.selectedSeats1 = [];
                        this.selectedmembership = [];
                        this.draftselectedmember = [];

                        this.loadBookingFlag = false;
                    }
                },
                error: () => {
                    this.loadBookingFlag = false;
                    this.selectedSeatsIndex = [];
                    this.selectedSeatsIDs = [];
                    this.selectedSeats1 = [];
                    this.selectedmembership = [];
                    this.draftselectedmember = [];

                },
            });
        }
    }

    goBacks() {
        const target = document.getElementById('tugoz-container') as HTMLElement;
        if (target) {
            target.style.display = 'none';
        }
        try {

            this.location.back();
        } catch (error) {
            this.router.navigate(['/home'], { replaceUrl: true }); // fallback
        }
        if (this.istugoz == true)
            this.closeTugoz();


    }
    tugozid: any = 0;
    istugoz = false;

    handleAllRemovalAndRelease() {
        this.loadBookingFlag = true;
        const tempid = localStorage.getItem('deviceId');
        // const memberrrrrrid = this.userID ? this.userID : this.withoutloginmemberid;


        let couponCall = of(null);
        let releaseCall = of(null);
        if (this.coupanapplies) {
            // const couponPayload = {
            //     COUPON_CODE: this.applycode,
            //     MEMBER_ID: memberrrrrrid,
            // };
            const couponPayload =
            {
                // ...this.allpayyload,
                // "COUPON_ID": this.selectedcupon.ID,
                COUPON_CODE: this.applycode,
                MEMBER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                EVENT_DETAIL_ID: this.bookingMeta?.ID,
                // VENUE_ID: this.selectedVenue.id,
                // EVENT_ID: this.eventID,
                // CATEGORY_ID: this.selectedcategoryId,
                // CITY_ID: this.selectedVenue.CITY_ID,

                SESSION_ID: this.SESSION_ID,
                "TEMP_UNIQUE_ID": tempid,
                CART_ID: null,
                "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
            }

            // const couponPayload =
            // {

            //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
            //     "TEMP_UNIQUE_ID": tempid,
            //     SESSION_ID: this.SESSION_ID,
            //     COUPON_CODE: this.applycode,
            //     MEMBER_ID: this.userID ? this.userID : this.withoutloginmemberid,
            //     EVENT_DETAIL_ID: this.bookingMeta?.ID,
            //     VENUE_ID: this.selectedVenue.id,
            //     EVENT_ID: this.eventID,
            //     CATEGORY_ID: this.selectedcategoryId,
            //     CITY_ID: this.selectedVenue.CITY_ID
            // }

            // var obj = {
            //     "TEMP_UNIQUE_ID": tempid,
            //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "LOG_TYPE": "INFO",
            //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
            //     "LOG_TEXT": "Coupon Remove Combine",
            //     "USER_DATA": JSON.stringify(couponPayload)
            // }

            // this.apiService.actionLogsAdd(obj).subscribe({
            //     next: (data: any) => {
            //     }
            // });

            couponCall = this.apiService.removeCouponDATA(couponPayload).pipe(
                catchError(() => of(null))
            );
        } else {
            this.coupanapplies = false;
            this.applycode = '';
            this.selectedcupon = [];
        }
        if ((this.selectedSeats1 && this.Hoisting_Type == 'U') || (this.Hoisting_Type == 'C' && this.selectedSeatsIndex.length > 0)) {
            const releasePayload = {
                // SEAT_NUMBERS: this.allpayyload?.SEAT_NUMBERS,
                // HOSTING_TYPE: this.Hoisting_Type,
                // EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                // TEMP_UNIQUE_ID: tempid,
                // RESERVATION_MODE: this.selectedVenue.RESERVATION_MODE,
                // ...this.allpayyload


                SEAT_NUMBERS: this.allpayyload?.SEAT_NUMBERS,
                HOSTING_TYPE: this.Hoisting_Type,
                RESERVATION_MODE: this.selectedVenue.RESERVATION_MODE,
                EVENT_TICKET_BOOKING_ID: this.bookingMeta?.ID,
                TEMP_UNIQUE_ID: tempid,
                SESSION_ID: this.SESSION_ID,
                IS_PLAN_USED: !!this.selectedmembership?.ID,
                PLAN_ID:
                    this.selectedmembership?.ID != undefined &&
                        this.selectedmembership?.ID != ''
                        ? this.selectedmembership.ID
                        : null,
                MEMBER_ID: this.userID ? this.userID : this.withoutloginmemberid,
                ...this.allpayyload,
            };
            // var obj = {
            //     "TEMP_UNIQUE_ID": tempid,
            //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
            //     "LOG_TYPE": "INFO",
            //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
            //     "LOG_TEXT": "Seat Release Combine",
            //     "USER_DATA": JSON.stringify(releasePayload)
            // }

            // this.apiService.actionLogsAdd(obj).subscribe({
            //     next: (data: any) => {
            //     }
            // });
            releaseCall = this.apiService.releaseSeat(releasePayload).pipe(
                catchError(() => of(null))
            );


        }
        forkJoin([couponCall, releaseCall]).subscribe({
            next: () => {
                var obj = {
                    "TEMP_UNIQUE_ID": tempid,
                    "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                    "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                    "LOG_TYPE": "INFO",
                    "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                    "LOG_TEXT": "Seat Release Combine Success",
                    "USER_DATA": JSON.stringify({ releaseCall, couponCall })
                }

                this.apiService.actionLogsAdd(obj).subscribe({
                    next: (data: any) => {
                    }
                });
                this.loadBookingFlag = false;
                this.coupanapplies = false;
                this.applycode = '';
                this.selectedcupon = [];
                setTimeout(() => {
                    this.clearSessionIdOnUnload = this.activeStep !== 3;
                    location.reload();
                }, 1000);

            },
            error: () => {
                var obj = {
                    "TEMP_UNIQUE_ID": tempid,
                    "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                    "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                    "LOG_TYPE": "INFO",
                    "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                    "LOG_TEXT": "Seat Release Combine Error",
                    "USER_DATA": JSON.stringify({ releaseCall, couponCall })
                }

                this.apiService.actionLogsAdd(obj).subscribe({
                    next: (data: any) => {
                    }
                });
                this.loadBookingFlag = false;
                setTimeout(() => {
                    this.clearSessionIdOnUnload = this.activeStep !== 3;
                    location.reload();
                }, 1000);

            }
        });
    }
    generateQRCode(): any {
        let qrText = "{'Booking_Code':'" + this.BOOKING_CODE + "'}";
        try {
            const qrCodeDataURL = QRCode.toDataURL(qrText);
            qrCodeDataURL;
        } catch (err) {
            // console.error('QR code generation failed', err);
        }
    }

    qrCodeDataURL: any = ''
    ticketData: any;
    formatToDDMMYYYY111(inputDate: any): string {
        let date: Date;

        if (!inputDate) return 'Invalid date';

        // DD-MM-YYYY (SAFE)
        if (/^\d{2}-\d{2}-\d{4}$/.test(inputDate)) {
            const [day, month, year] = inputDate.split('-');
            date = new Date(+year, +month - 1, +day);
        }

        // YYYY-MM-DD (SAFE)
        else if (/^\d{4}-\d{2}-\d{2}$/.test(inputDate)) {
            const [year, month, day] = inputDate.split('-');
            date = new Date(+year, +month - 1, +day);
        }

        // Date object (SAFE)
        else if (inputDate instanceof Date) {
            date = inputDate;
        }

        // ❌ Block everything else (prevents timezone bugs)
        else {
            return 'Invalid date';
        }

        if (isNaN(date.getTime())) {
            return 'Invalid date';
        }

        const dd = String(date.getDate()).padStart(2, '0');
        const mm = String(date.getMonth() + 1).padStart(2, '0');
        const yyyy = date.getFullYear();

        return `${yyyy}-${mm}-${dd}`; // or `${dd}-${mm}-${yyyy}`
    }

    // formatToDDMMYYYY111(inputDate: any): string {
    // let date: Date;

    // // Handle DD-MM-YYYY input
    // if (/^\d{2}-\d{2}-\d{4}$/.test(inputDate)) {
    // const [day, month, year] = inputDate.split('-');
    // date = new Date(`${year}-${month}-${day}`);
    // } else {
    // date = new Date(inputDate);
    // }

    // if (isNaN(date.getTime())) {
    // return 'Invalid date';
    // }

    // const day = String(date.getDate()).padStart(2, '0');
    // const month = String(date.getMonth() + 1).padStart(2, '0');
    // const year = date.getFullYear();

    // // return `${day}-${month}-${year}`;
    // return `${year}-${month}-${day}`;

    // }
    // generateUniqueKey(prefix = 'KEY', keyLength = 6): string {
    //     const WINDOW_NAME_FLAG = 'is_not_duplicate';
    //     if ((sessionStorage.getItem('sessionid') == undefined || sessionStorage.getItem('sessionid') == null) || window.name != WINDOW_NAME_FLAG) {
    //         const now = new Date();
    //         const dateTime = now.toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
    //         const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    //         let randomKey = '';
    //         for (let i = 0; i < keyLength; i++) {
    //             randomKey += chars.charAt(Math.floor(Math.random() * chars.length));
    //         }
    //         window.name = WINDOW_NAME_FLAG;
    //         sessionStorage.setItem('sessionid', `${prefix}-${dateTime}-${randomKey}`);
    //         return `${prefix}-${dateTime}-${randomKey}`;
    //     } else {

    //         return sessionStorage.getItem('sessionid')!;
    //     }
    // }

    generateTabSessionId(prefix = 'KEY', keyLength = 6): string {
        const TAB_KEY = 'sessionid';
        const WINDOW_FLAG = 'tab_initialized';
        const TAB_UUID_KEY = 'all_open_tabs';

        // 1️⃣ Reload → return same session
        if (window.name == WINDOW_FLAG && sessionStorage.getItem(TAB_KEY)) {
            return sessionStorage.getItem(TAB_KEY)!;
        }

        // 2️⃣ Generate per-tab UUID (cloned in duplicate tabs)
        let myUUID = sessionStorage.getItem('TAB_UUID');
        if (!myUUID) {
            myUUID = Math.random().toString(36).substring(2);
            sessionStorage.setItem('TAB_UUID', myUUID);
        }

        // 3️⃣ Read global UUID list from localStorage
        let list = JSON.parse(localStorage.getItem(TAB_UUID_KEY) || '[]');

        // 4️⃣ Check if UUID already present → **duplicate tab**
        const isDuplicateTab = list.includes(myUUID);

        // 5️⃣ If not present → add to list (real tab)
        if (!isDuplicateTab) {
            list.push(myUUID);
            localStorage.setItem(TAB_UUID_KEY, JSON.stringify(list));
        }

        // 6️⃣ Generate sessionId
        let sessionId = '';
        if (!sessionStorage.getItem(TAB_KEY) || isDuplicateTab) {
            const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
            let rand = '';
            for (let i = 0; i < keyLength; i++) {
                rand += chars.charAt(Math.floor(Math.random() * chars.length));
            }
            const ts = new Date().toISOString().replace(/[-:.TZ]/g, '').slice(0, 14);
            sessionId = `${prefix}-${ts}-${rand}`;
            // console.log('sessionId=>', sessionId);
            sessionStorage.setItem(TAB_KEY, sessionId);
        } else {
            sessionId = sessionStorage.getItem(TAB_KEY)!;
        }

        window.name = WINDOW_FLAG;
        return sessionId;
    }





    dummytickets = []
    planselecteduseddata: any;
    ALREADY_USED_COUNT = 0;
    USED_COUNT = 0;
    applyformembershipnew() {
        this.selectedmembership = this.draftselectedmember;
        this.draftselectedmember = []
        this.planselecteduseddata = []
        this.tickets = [];
        this.selectedCount = 2;
        this.selectedSeats1 = [];
        this.selectedSeatsIDs = [];
        this.selectedSeatsIndex = [];
        this.PRSelectedSeatCount = 0;
        this.tickets = JSON.parse(JSON.stringify(this.dummytickets));
        this.ALREADY_USED_COUNT = 0
        var filter = { SUBSCRIPTION_PLAN_ID: this.selectedmembership.ID, EVENT_SCHEDULE_DETAILS_ID: this.EVENT_SCHEDULE_ID }
        this.apiService
            .selectPlan(
                filter, this.bookingMeta?.ID, this.userID, this.selectedmembership.ID, localStorage.getItem('deviceId'), this.SESSION_ID
            )
            .subscribe((data) => {
                if (data['code'] == 200) {
                    this.planselecteduseddata = data['data'][0];

                    // if (data.TEMP_UNIQUE_ID != undefined && data.TEMP_UNIQUE_ID != null && data.TEMP_UNIQUE_ID != '' && data.TEMP_UNIQUE_ID != ' ')
                    //     localStorage.setItem('deviceId', data.TEMP_UNIQUE_ID);

                    this.ALREADY_USED_COUNT = data.ALREADY_USED_COUNT;
                    this.USED_COUNT = Number(this.selectedmembership.MAX_OCCURENCES) - Number(data.USED_COUNT);

                    this.selectedSeatCount = 2;
                    const modal1 = document.getElementById('offerModal');
                    if (modal1) {
                        const bootstrapModal1 = bootstrap.Modal.getInstance(modal1) || new bootstrap.Modal(modal1);
                        bootstrapModal1.hide();
                    }
                    this.cuponloading = false;
                } else if (data['code'] == 409) {
                    this.toastr.error('Something went wrong, try again.', 'Error');
                    this.planselecteduseddata = [];
                    this.ALREADY_USED_COUNT = 0;
                    this.USED_COUNT = 0;
                    this.selectedSeatCount = 0;
                    this.draftselectedmember = [];
                    this.selectedmembership = [];
                    this.cuponloading = false;
                    this.clearSessionId();
                    this.SESSION_ID = this.generateTabSessionId();
                } else {
                }
            }, err => {
                this.toastr.error('Something went wrong, try again.', 'Error');
                this.planselecteduseddata = [];
                this.ALREADY_USED_COUNT = 0;
                this.USED_COUNT = 0;
                this.draftselectedmember = [];
                this.selectedmembership = [];
                this.selectedSeatCount = 0;
                this.cuponloading = false;
                this.clearSessionId();
                this.SESSION_ID = this.generateTabSessionId();
            });
    }

    clearmembershipnew() {
        var id = this.selectedmembership.ID
        this.selectedmembership = []
        this.planselecteduseddata = []
        this.draftselectedmember = []

        this.spinmembership = false;
        this.cuponloading = false;
        if (this.Hoisting_Type == 'U') {
            this.tickets = []
            this.tickets = JSON.parse(JSON.stringify(this.dummytickets));
        }
        if (id != undefined && id != null && id != '') {
            this.apiService
                .removeSelectedPlan(
                    this.bookingMeta?.ID, this.userID, id, localStorage.getItem('deviceId'), this.SESSION_ID
                )
                .subscribe((data) => {
                    if (data['code'] == 200) {
                    }
                })
        }

    }


    changemobile() {
        this.otp = ['', '', '', '', '', ''];
        const modal2 = document.getElementById('forverifyotp');
        const bootstrapModal2 = bootstrap.Modal.getInstance(modal2) || new bootstrap.Modal(modal2);
        bootstrapModal2.hide();
    }

    isAddDisabled(ticket: any): boolean {
        const maxTickets = ticket.MAX_TICKETS;
        const currentQty = ticket.QTY;
        var totalAvailable = 0
        if (!this.memberId || !this.selectedmembership?.ID || this.selectedVenue.RESERVATION_MODE == 'V') {
            totalAvailable = ticket.REGULAR_SEATS;
        } else {
            totalAvailable = ticket.AVAILABLE;
        }




        return (
            totalAvailable <= 0 ||
            currentQty >= totalAvailable ||
            currentQty >= maxTickets
        );
    }

    toMySQLTime(time12h: string): string {
        const [time, modifier] = time12h.split(' '); // ["12:25", "AM"]
        let [hours, minutes] = time.split(':').map(Number);

        if (modifier == 'AM' && hours == 12) {
            hours = 0; // 12 AM -> 00
        }
        if (modifier == 'PM' && hours != 12) {
            hours += 12; // add 12 for PM (except 12 PM)
        }

        return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:00`;
    }

    getTicketStatusLabel(percent: number): string {

        if (percent == 100) return 'Sold Out';
        if (percent >= 90) return 'Almost Sold Out';
        if (percent >= 70) return 'Filling Fast';
        return '';
    }
    formFields: any = []

    userExtraInfo: any = {};


    formData: any = {};
    EXTRA_INFORMATION_DATA: any
    onSubmit2(form: NgForm) {
        if (!form.valid) {
            this.toastr.error('Please fill all the required fields ', '');
            return;
        }

        for (let field of this.formFields) {
            let value = this.userExtraInfo[field.model];

            if (field.type == 'date-range') {
                const start = this.userExtraInfo[field.model + '_start'];
                const end = this.userExtraInfo[field.model + '_end'];

                if (field.required && (!start || !end)) {
                    this.toastr.error(`Please select both start and end dates for "${field.label}".`);
                    return;
                }
                continue;
            }

            if (field.required) {
                if (!value || value.toString().trim() == '') {
                    this.toastr.error(`"${field.label}" is required. Please provide a valid value.`);
                    return;
                }

                if (field.pattern && value) {
                    try {
                        let sanitized = field.pattern.replace(/^\/|\/$/g, '');
                        sanitized = sanitized.replace(/(\W|^)d(\{[0-9,]+\}|[+*?])/g, '$1\\d$2');
                        const regex = new RegExp(sanitized);
                        if (!regex.test(value)) {
                            this.toastr.error(`"${field.label}" does not match the required format.`);
                            return;
                        }
                    } catch (e) {
                        // console.warn(`Invalid regex for ${field.label}: ${field.pattern}`);
                    }
                }

                if ((field.type == 'mobile' || field.label.toLowerCase().includes("mobile")) && value) {
                    if (!/^[6-9]\d{9}$/.test(value)) {
                        this.toastr.error(`Please enter a valid 10-digit mobile number for "${field.label}".`);
                        return;
                    }
                }

                if ((field.type == 'email' || field.label.toLowerCase().includes("email")) && value) {
                    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) {
                        this.toastr.error(`Please enter a valid email address for "${field.label}".`);
                        return;
                    }
                }
            }
        }

        if (form.valid) {
            const labelValueData: any = {};
            this.formFields.forEach((field: any) => {
                if (field.type == 'Range Picker' || field.DATE_PICKER_TYPE == 'Range Picker') {
                    labelValueData[field.label] = [this.userExtraInfo[field.model + '_start'], this.userExtraInfo[field.model + '_end']];
                } else {
                    labelValueData[field.label] = this.userExtraInfo[field.model];
                }
            });

            this.EXTRA_INFORMATION_DATA = labelValueData;
            this.closeModal();
            this.proceed();
            // this.toastr.success('Extra Information Saved Successfully.');
        }

    }
    handleInput(event: any, field: any) {
        const value = event.target.value;
        const panRegex = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

        if (field.VALIDATION_PATTERN == "/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/") {
            event.target.value = value.toUpperCase();
            this.userExtraInfo[field.model] = event.target.value;
        }

        if (this.userExtraInfo?.controls[field.name]) {
            this.userExtraInfo.controls[field.name].markAsUntouched();
        }
    }

    onCancel(form: NgForm) {
        form.resetForm();
        this.userExtraInfo = {};
    }



    formSubmitted = false


    closeModal() {
        const modal = document.getElementById('dynamicFormModal');
        if (modal) {
            const bootstrapModal1 = bootstrap.Modal.getInstance(modal) || new bootstrap.Modal(modal);
            bootstrapModal1.hide();
        }
    }

    onMultiCheckboxChange(event: any, model: string) {
        if (!this.userExtraInfo[model]) {
            this.userExtraInfo[model] = [];
        }

        const selectedOptions = this.userExtraInfo[model];
        const value = event.target.value;

        if (event.target.checked) {
            selectedOptions.push(value);
        } else {
            const index = selectedOptions.indexOf(value);
            if (index > -1) selectedOptions.splice(index, 1);
        }
    }
    onMultiSelectChange(event: any, model: string) {
        const selected: string[] = Array.from(event.target.selectedOptions).map((o: any) => o.value);
        this.userExtraInfo[model] = selected;
    }



    getextraInfo(apiFields: any) {
        this.formFields = apiFields.map((field: any) => {
            let type = '';
            let options = [];

            switch (field.INPUT_TYPE.toLowerCase()) {
                case 'email':
                    type = 'email';
                    break;
                case 'mobile number':
                    type = 'mobile';
                    break;
                case 'text':
                    type = 'text';
                    break;
                case 'number':
                    type = 'number';
                    break;
                case 'input':
                    type = 'text';
                    break;
                case 'input number':
                    type = 'number';
                    break;
                case 'text area':
                    type = 'textarea';
                    break;
                case 'radio button':
                    type = 'radio';
                    break;
                case 'checkbox':
                    type = 'multi-checkbox';
                    break;
                case 'select':
                    type = field.DROPDOWN_TYPE?.toLowerCase() == 'multi select'
                        ? 'multi-select'
                        : 'select';
                    break;
                case 'date picker':
                    type = field.DATE_PICKER_TYPE?.toLowerCase() == 'range picker' ? 'date-range' : 'date';
                    break;
                case 'time picker':
                    type = 'time';
                    break;
                case 'switch':
                    type = 'switch';
                    break;

                case 'range':
                    type = 'range';
                    break;
            }

            try {
                options = JSON.parse(field.OPTIONS || '[]').map((opt: any) => ({
                    label: opt.OPTION_LABEL || '',
                    value: opt.OPTION_VALUE || ''
                }));
            } catch {
                options = [];
            }

            return {
                ...field,
                type,
                name: field.NG_MODEL,
                model: field.NG_MODEL,
                label: field.LABEL_NAME,
                placeholder: field.PLACEHOLDER,
                required: !!field.IS_REQUIRED,
                pattern: field.VALIDATION_PATTERN && field.VALIDATION_PATTERN.toLowerCase() != 'none'
                    ? field.VALIDATION_PATTERN
                    : null,
                options
            };
        });


    }
    // @ViewChild('ctrl', { static: false }) ctrl!: NgModel;


    emailpattern = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*\.[a-zA-Z]{2,}$/;
    mobilepattern = /^[6-9]\d{9}$/;


    getSanitizedPattern(rawPattern: string | null): string {
        if (!rawPattern || rawPattern == 'None') return '';
        let sanitized = rawPattern.replace(/^\/|\/$/g, '');
        sanitized = sanitized.replace(/(\W|^)d(\{[0-9,]+\})/g, '$1\\d$2');

        return sanitized;
    }


    to12HourFormat(time: string | undefined | null): string {
        if (!time) return "";

        let hours: number, minutes: number;

        // Case 1: 24-hour format like 18:04 or 18:04:00
        if (/^([01]\d|2[0-3]):[0-5]\d(:[0-5]\d)?$/.test(time)) {
            const parts = time.split(":");
            hours = parseInt(parts[0], 10);
            minutes = parseInt(parts[1], 10);
        }
        // Case 2: Already in 12-hour format (just return normalized)
        else if (/^(0?[1-9]|1[0-2]):[0-5][0-9]\s?(AM|PM)$/i.test(time)) {
            return time.toUpperCase().replace(/\s+/, " ");
        }
        else {
            return time; // Unknown format, return as is
        }

        // Convert to 12-hour
        const suffix = hours >= 12 ? "PM" : "AM";
        hours = hours % 12 || 12; // Convert "0" to "12"
        const formatted = `${hours.toString().padStart(2, "0")}:${minutes
            .toString()
            .padStart(2, "0")} ${suffix}`;

        return formatted;
    }

    private tugozInstance: any;

    private openTugoz() {
        if (!this.tugozid) return;
        const target = document.getElementById('tugoz-container') as HTMLElement;
        if (target) {
            target.style.display = 'block';
        }


        setTimeout(() => {
            const el = document.querySelector('.overlay') as HTMLElement;
            if (el) el.style.display = 'none';
            const loader1 = document.querySelector('#loadingDiv') as HTMLElement | null;
            if (loader1) {
                loader1.style.display = 'none';
            }
        }, 100);
        let loadingDivRemoveCount = 0;

        const observer = new MutationObserver(() => {
            const loader1 = document.querySelector('#loadingDiv') as HTMLElement | null;
            // console.log('here1');
            // Handle #loadingDiv (allow removing twice)
            if (loader1) {
                setTimeout(() => {
                    loader1.style.display = 'none';
                    this.loadBookingFlag2 = false;
                }, 4000);
                loadingDivRemoveCount++;

            } else {
                setTimeout(() => {
                    this.loadBookingFlag2 = false;
                }, 4000);

            }

            // Disconnect observer only if both conditions satisfied
            if (loadingDivRemoveCount >= 1) {
                observer.disconnect();
                // console.log('Stopped observing (all loaders handled)');
            }
        });


        if (target) {
            observer.observe(target, { childList: true, subtree: true });
            // console.log('here2');
            setTimeout(() => {
                this.loadBookingFlag2 = false;
            }, 4000);

        } else {
            this.loadBookingFlag2 = false;
            // console.log('here3');
            setTimeout(() => {
                this.loadBookingFlag2 = false;
            }, 4000);
        }
    }

    private closeTugoz() {
        if (this.tugozInstance) {
            try {
                // Tugoz doesn’t expose destroy API, so manually clean container
                const container = document.getElementById("tugoz-container");
                if (container) container.innerHTML = "";
                this.tugozInstance = null;
            } catch (e) {
                console.warn("Error while closing Tugoz:", e);
            }
        }
    }

    resendOtp() {
        this.otp = ['', '', '', '', '', ''];
        this.IS_RESEND = true;
        this.onSubmit({});
    }

    // resendOtp() {
    // this.otp = ['', '', '', '', '', '']
    // // this.startTimer();
    // // this.toastr.info('OTP has been resent. Please check your whats app.', 'Info');
    // this.IS_RESEND = true;
    // this.isSendingOtp = true;
    // this.getotpandverify = true;

    // const payload = {

    // "TYPE": "M",
    // "VALUE": this.user.MOBILE
    // };

    // this.apiService.sendOTPwhilebooking(payload).subscribe({
    // next: (successCode: any) => {
    // if (successCode.code == '200') {

    // this.toastr.success(
    // 'OTP has been resent. Please check your whats app.',
    // 'Success'
    // );
    // const modal = new bootstrap.Modal(document.getElementById('forverifyotp')!);
    // modal.show();
    // this.getotpandverify = false;
    // this.startTimer();
    // } else {
    // this.getotpandverify = false;
    // this.toastr.error('Failed to resend OTP. Please try again.', 'Error');
    // }

    // },
    // error: () => {

    // this.toastr.error(
    // 'Error in resending OTP. Please try again later.',
    // 'Error'
    // );
    // },
    // complete: () => {
    // this.isSendingOtp = false;
    // },
    // });
    // }

    VerifyOTP() {
        this.otpTouched = true;

        if (this.otpInvalid) {
            this.toastr.warning('Please enter a valid OTP.', 'Warning');
            return;
        }

        this.isverifyOTP = true;

        const data = {
            NAME: this.user.NAME,
            MOBILE_NO: this.user.MOBILE,
            EMAIL_ID: this.user.EMAIL,
            OTP: this.otp.join(''),
            "TYPE": "M",
            STATUS: true,
            IS_MOBILE_VERIFIED: true,
            IS_REGISTERED: true,
            CLIENT_ID: 1
        };

        this.loadingRecords = true;

        // var obj = {
        //     "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
        //     "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
        //     "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
        //     "LOG_TYPE": "INFO",
        //     "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
        //     "LOG_TEXT": "Verify OTP while booking",
        //     "USER_DATA": JSON.stringify(data)
        // }

        // this.apiService.actionLogsAdd(obj).subscribe({
        //     next: (data: any) => {
        //     }
        // });
        this.apiService.verifyOTPwhilebooking(data).subscribe({
            next: (successCode: any) => {
                var obj = {
                    "TEMP_UNIQUE_ID": localStorage.getItem('deviceId'),
                    "MEMBER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                    "USER_ID": this.userID ? this.userID : this.withoutloginmemberid,
                    "LOG_TYPE": "INFO",
                    "EVENT_TICKET_BOOKING_ID": this.bookingMeta?.ID,
                    "LOG_TEXT": "Verify OTP while booking Response",
                    "USER_DATA": JSON.stringify({
                        'request': data,
                        'response': successCode
                    })
                }

                this.apiService.actionLogsAdd(obj).subscribe({
                    next: (data: any) => {
                    }
                });
                if (successCode.code == 200) {
                    this.toastr.success('Otp Verified', 'Success');
                    this.isverifyOTP = false;
                    this.otp = ['', '', '', '', '', ''];
                    this.loadingRecords = false;
                    this.withoutloginmemberid = successCode.memberId
                    this.otpverifed = true
                    const modal2 = document.getElementById('forverifyotp');
                    const bootstrapModal2 = bootstrap.Modal.getInstance(modal2) || new bootstrap.Modal(modal2);
                    bootstrapModal2.hide();
                }
                else if (successCode.code == 301) {
                    this.toastr.success('Otp Verified', 'Success');

                    this.isverifyOTP = false;
                    this.otp = ['', '', '', '', '', ''];
                    this.loadingRecords = false;
                    this.withoutloginmemberid = successCode.memberId
                    this.otpverifed = true
                    const modal2 = document.getElementById('forverifyotp');
                    const bootstrapModal2 = bootstrap.Modal.getInstance(modal2) || new bootstrap.Modal(modal2);

                    bootstrapModal2.hide();
                    setTimeout(() => {
                        const backdrop = document.querySelector('.modal-backdrop');
                        if (backdrop) {
                            backdrop.remove();
                        }
                        document.body.classList.remove('modal-open');
                    }, 200);
                    // const modal2 = document.getElementById('forverifyotp');
                    // const bootstrapModal2 = bootstrap.Modal.getInstance(modal2) || new bootstrap.Modal(modal2);
                    bootstrapModal2.hide();
                }
                else if (successCode.code == 404) {
                    this.isverifyOTP = false;
                    this.toastr.error(
                        successCode.message || 'Invalid OTP for Mobile Number.',
                        'Error'
                    );
                } else {
                    this.isverifyOTP = false;
                    this.toastr.error(
                        'An unexpected error occurred. Please try again.',
                        'Error'
                    );
                }
            },
            error: (errorResponse: any) => {
                this.isverifyOTP = false;
                this.loadingRecords = false;
                const errorCode = errorResponse?.error?.code;
                // //console.error('verifyOTP API failed:', errorResponse);

                if (errorCode == 300) {

                    this.toastr.error(
                        'Invalid request. Please check the entered details.'
                    );
                } else {
                    this.toastr.error('Something went wrong. Please try again.');
                }
                this.loadingRecords = false;
            },
        });
    }

    convertWebsiteJsonToAdminFormat(flatData: any[]): any[] {
        const screenMap: Record<string, any> = {};
        const seatCountMap: Record<string, Record<string, number>> = {}; // screenKey -> { RN -> count }

        // STEP 1: Single-pass counting
        for (const item of flatData) {
            const screenKey = item.SN || 'default';
            const rowName = item.R_RN || item.RN || 'Unknown';

            seatCountMap[screenKey] ??= {};
            seatCountMap[screenKey][rowName] = (seatCountMap[screenKey][rowName] || 0) + 1;
        }

        // STEP 2: Compute MSC per screen
        const mscMap: Record<string, number> = {};
        for (const [screenKey, rows] of Object.entries(seatCountMap)) {
            const counts = Object.values(rows) as number[];
            mscMap[screenKey] = counts.length ? Math.min(...counts) : 0;
        }

        // STEP 3: Build final screenMap structure efficiently
        for (const item of flatData) {
            const screenKey = item.SN || 'default';

            if (!screenMap[screenKey]) {
                screenMap[screenKey] = {
                    //id: item.id,
                    ML: item.ML,
                    A: item.A,
                    MW: item.MW,
                    ST: item.ST,
                    MH: item.MH,
                    SN: item.SN,
                    SRN: item.SRN,
                    C: item.C,
                    CT: item.CT,
                    BT: item.BT,
                    BF: item.BF,
                    CB: item.CB,
                    SP: item.SP,
                    CS: item.CS,
                    RS: item.RS,
                    SL: item.SL,
                    SW: item.SW,
                    T: item.T,
                    W: item.W,
                    H: item.H,
                    IA: item.IA,
                    IT: item.IT,
                    AR: item.AR,
                    ISSWN: item.ISSWN,
                    D: item.D,
                    isEditable: item.isEditable,
                    R: [],
                    MSC: mscMap[screenKey] || 0
                };
            }


            const screen = screenMap[screenKey];


            let row3 = screen.R.find((r: any) => r.RN == item.R_RN);
            let row2 = screen.R.findLastIndex((r: any) => r.RN == item.R_RN);
            let row = row3;


            if (row2 != undefined && row2 == screen.R.length - 1)
                row = screen.R[row2];

            // row2 != undefined && row2 < screen.R.length - 1


            if (!row || (row && row.ST.length == screenMap[screenKey]['MSC'])) {
                row = {
                    //id: item.id,
                    RN: item.R_RN,
                    IRG: item.R_IRG,
                    IRH: item.R_IRH,
                    IRHS: item.R_IRHS,
                    IRSP: item.R_IRSP,
                    IRST: item.R_IRST,
                    IRSNA: item.R_IRSNA,
                    AV: item.R_AV,
                    M: item.R_M,
                    AR: item.R_AR,
                    RM: item.R_RM,
                    T: item.R_T,
                    BF: item.R_BF,
                    IRPR: item.R_IRPR, //
                    IVIP: item.R_IVIP, //
                    ST: [],
                };
                screen.R.push(row);
            }

            row.ST.push({
                id: item.id,
                N: item.S_N,
                //
                R: item.S_R,
                // PR: item.S_PR,
                PR: Number(item.S_PR),

                //
                GN: item.S_GN,
                IB: item.S_IB,
                IH: item.S_IH,
                IHS: item.S_IHS,
                SNA: Number(item.S_SNA),
                IAB: item.S_IAB,
                IS: item.S_IS,
                IN: item.S_IN,
                ML: item.S_ML,
                MR: item.S_MR,
                ICG: item.S_ICG,
                ID: item.S_ID,
                TOP: item.S_TOP,
                AT: item.S_AT,
                W: Number(item.S_W),
                H: Number(item.S_H),
                Z: item.S_Z,
                L: item.S_L,
                M: item.S_M,
                MT: item.S_MT,
                T: item.S_T,
                SP: item.S_SP,
                SG: item.S_SG,
                ST: item.S_ST,
                SV: item.S_SV,
                D: item.S_D,
                VIP: item.S_VIP,
                AR: item.S_AR,
                C: item.S_C ?? item.C,
                CT: item.S_CT ?? item.CT,
                CB: item.S_CB ?? item.CB,
            });
        }

        // Object.values(screenMap).forEach((screen: any) => {
        // screen.R.forEach((row: any) => {
        // row.ST.sort((a: any, b: any) => a.GN - b.GN);
        // });
        // });

        return Object.values(screenMap);
    }

    @ViewChild('zoomWrapper', { static: true }) wrapper!: ElementRef<HTMLDivElement>;
    @ViewChild('zoomContent', { static: true }) content!: ElementRef<HTMLDivElement>;

    // getSectionData() {
    // const finalSectionList = [];
    // let maxWidth = 0;



    // for (const section of this.SCREEN_MASTER.LAYOUT_JSON) {
    // // Flatten all seats ignoring naming rows (N=0 && SNA=0)
    // const realSeats =
    // section.R?.flatMap(
    // (row: any) =>
    // row.ST?.filter((seat: any) => !(seat.N == 0 && seat.SNA == 0)) ||
    // []
    // ) || [];
    // // Skip section if all real seats are SNA=1
    // if (
    // realSeats.length > 0 &&
    // realSeats.every((seat: any) => seat.SNA == 1)
    // ) {
    // continue;
    // }
    // section.isEditable = false;
    // const firstRowSeats = section.R?.[0]?.ST?.length || 0;
    // const currentWidth = (firstRowSeats + 1) * 24;
    // if (currentWidth > maxWidth) {
    // maxWidth = currentWidth;
    // }
    // const seatTypeMap = new Map();
    // let totalSeats = 0;
    // let bookedSeats = 0;

    // for (const row of section.R || []) {
    // for (const seat of row.ST || []) {
    // if (seat.SNA == 1) continue;

    // totalSeats += 1;
    // if (seat.IB == 'B' || seat.IB == 'P') bookedSeats += 1;

    // const price = Number(seat.SP);
    // const color = seat.CB;
    // const key = `${price}-${color}`;
    // const bordercolor = section.CB;

    // const seatType = seatTypeMap.get(key) || {
    // price,
    // color,
    // totalSeats: 0,
    // bordercolor: 'black',
    // };
    // seatType.totalSeats += 1;
    // seatTypeMap.set(key, seatType);
    // }
    // }

    // let availability = 'Available';
    // if (bookedSeats >= totalSeats) {
    // availability = 'Sold Out';
    // } else if (bookedSeats / totalSeats >= 0.7) {
    // availability = 'Almost Full';
    // } else if (bookedSeats / totalSeats >= 0.5) {
    // availability = 'Filling Fast';
    // }

    // finalSectionList.push({
    // sectionName: section.SN,
    // seatTypes: Array.from(seatTypeMap.values()),
    // availability,
    // });
    // }

    // this.finalSectionList = finalSectionList;
    // this.sectionList = finalSectionList;
    // this.maxWidth = maxWidth;

    // this.translateY = 0;
    // this.translateX = 330;
    // this.zoomLevel = 0.3;
    // setTimeout(() => {
    // var wrapper = document.getElementById('zoom-wrapper');
    // var content = document.getElementById('zoom-content');
    // if (wrapper && content) {
    // const wrapperWidth = wrapper.offsetWidth;
    // const wrapperHeight = wrapper.offsetHeight;

    // const contentWidth = content.scrollWidth;
    // const contentHeight = content.scrollHeight;
    // const widthScale = wrapperWidth > contentWidth ? 1 : wrapperWidth / contentWidth;
    // const heightScale = wrapperHeight > contentHeight ? 1 : wrapperHeight / contentHeight;
    // // Pick the smaller scale so content fits in both dimensions
    // this.zoomLevel = Math.min(widthScale, heightScale);
    // if (this.zoomLevel > 0.3)
    // this.zoomLevel = this.zoomLevel - 0.1;
    // }

    // if (wrapper && content) {
    // this.centerContent();
    // this.clampTranslate();
    // }
    // }, 1000);
    // }
    zoomLevel = 0.7;
    minZoom = 0.3;
    maxZoom = 1.13;
    zoomStep = 0.1;
    translateX = 0;
    translateY = 0;

    initialDistance = 0;
    initialZoom: any = 1;

    private isDragging = false;
    private startX = 0;
    private startY = 0;
    private origX = 0;
    private origY = 0;
    getSectionData() {
        const finalSectionList = [];
        let maxWidth = 0;
        let maxHeight = 0;


        for (const section of this.SCREEN_MASTER.LAYOUT_JSON) {

            const realSeats =
                section.R?.flatMap(
                    (row: any) =>
                        row.ST?.filter(
                            (seat: any) =>
                                !(
                                    (seat.SNA == 0 && seat.N == 0) ||
                                    (seat.SNA == 1 && seat.N != 0)
                                )
                        ) || []
                ) || [];

            // Skip section if all real seats are ignored or unavailable
            if (realSeats.length == 0) continue;
            maxHeight = maxHeight + (Number(section.H) - 38);
            section.isEditable = false;
            // const firstRowSeats = section.R?.[0]?.ST?.length || 0;
            const currentWidth = Number(section.W)
            if (currentWidth > maxWidth) {
                maxWidth = currentWidth;
            }

            const seatTypeMap = new Map();
            let totalSeats = 0;
            let bookedSeats = 0;

            for (const row of section.R || []) {
                for (const seat of row.ST || []) {

                    if (
                        ((seat.SNA == 0 && seat.N == 0) ||
                            (seat.SNA == 1 && seat.N != 0))
                    )
                        continue;

                    totalSeats += 1;
                    if (seat.IB == 'B' || seat.IB == 'P') bookedSeats += 1;

                    const price = Number(seat.SP);
                    const color = seat.CB;
                    const subname = seat.SG;
                    const key = `${price}-${color}`;
                    const bordercolor = seat.C ? seat.C : section.C;

                    const seatType = seatTypeMap.get(key) || {
                        price,
                        color,
                        totalSeats: 0,
                        bordercolor,
                        subname
                    };
                    seatType.totalSeats += 1;
                    seatTypeMap.set(key, seatType);
                }
            }

            // Compute availability
            // console.log('bookedSeats', bookedSeats);
            // console.log('totalSeats', totalSeats);

            let availability = 'Available';

            if (totalSeats > 0) {
                const percentage = (bookedSeats / totalSeats) * 100;

                if (percentage >= 100) availability = 'Sold Out';
                else if (percentage >= 90) availability = 'Almost Sold Out';
                else if (percentage >= 70) availability = 'Filling Fast';
            }


            // if (availability != 'Sold Out')
            finalSectionList.push({
                sectionName: section.SN,
                seatTypes: Array.from(seatTypeMap.values()),
                availability,
            });

        }
        // console.log('finalSectionList', finalSectionList);
        this.finalSectionList = finalSectionList;
        this.sectionList = finalSectionList;
        this.maxWidth = maxWidth;
        this.maxHeight = maxHeight;
        // Reset zoom and translation
        // this.translateY = 0;
        // this.translateX = 330;
        // this.zoomLevel = 0.3;
        // this.setZoom(this.zoomLevel - this.zoomStep);
        // Reset zoom and translation
        this.translateX = 0;
        this.translateY = 0;
        this.zoomLevel = 0.8;

        setTimeout(() => {
            const wrapper = document.getElementById('zoom-wrapper');
            const content = document.getElementById('zoom-content');

            if (!wrapper || !content) return;

            // const wrapperWidth = wrapper.offsetWidth;
            // const wrapperHeight = wrapper.offsetHeight;

            // const contentWidth = content.scrollWidth;
            // const contentHeight = content.scrollHeight;

            // // Calculate scale ratios for both dimensions
            // const widthScale = wrapperWidth / contentWidth;
            // const heightScale = wrapperHeight / contentHeight;

            // // Fit to the smaller ratio (so both dimensions are inside wrapper)
            // let fitZoom = Math.min(widthScale, heightScale);

            // // Respect your minimum zoom
            // fitZoom = Math.max(fitZoom, this.minZoom);

            // // ✅ Apply your earlier rule:
            // // Allow zoom out if width is still larger than wrapper, even if height fits
            // const widthStillLarger = contentWidth * fitZoom > wrapperWidth;
            // const heightStillLarger = contentHeight * fitZoom > wrapperHeight;

            // // If both dimensions fit, stop zooming out further
            // if (!widthStillLarger && !heightStillLarger && fitZoom < this.zoomLevel) {
            //     console.log("⛔ Zoom-out prevented — content fully fits wrapper.");
            //     // return;
            // }

            // // ✅ Optional: smooth correction for better UX
            // // if (fitZoom > 0.3) fitZoom -= 0.1;

            // this.zoomLevel = +fitZoom;
            // // console.log("fitZoom", fitZoom);
            // // this.setZoom(this.zoomLevel);

            // if (wrapper && content) {
            //     this.centerContent();
            //     this.clampTranslate();
            // }

            this.updateContainerDimensions();
            this.contentWidth = content.scrollWidth;
            this.contentHeight = content.scrollHeight;
            this.fitContentInContainer(true); // Initial setup, force reset
        }, 500);


    }



    // private clampTranslate() {
    //     const wrapper = document.getElementById('zoom-wrapper');
    //     const content = document.getElementById('zoom-content');
    //     if (!wrapper || !content) return;

    //     const containerWidth = wrapper.offsetWidth;
    //     const containerHeight = wrapper.offsetHeight;
    //     const contentWidth = content.offsetWidth * this.zoomLevel;
    //     const contentHeight = content.offsetHeight * this.zoomLevel;

    //     const baseScrollMargin = 60;
    //     const scrollMarginBottom = Math.max(10, baseScrollMargin / this.zoomLevel);

    //     let minX, maxX, minY, maxY;

    //     // Horizontal clamp
    //     if (contentWidth <= containerWidth) {
    //         // Center content if smaller than container
    //         const centeredX = (containerWidth - contentWidth) / 2;
    //         minX = centeredX;
    //         maxX = centeredX;
    //     } else {
    //         // Allow dragging within boundaries
    //         minX = containerWidth - contentWidth; // left limit
    //         maxX = 0; // right limit
    //     }

    //     // Vertical clamp
    //     if (contentHeight <= containerHeight) {
    //         const centeredY = (containerHeight - contentHeight) / 2;
    //         minY = centeredY;
    //         maxY = centeredY;
    //     } else {
    //         minY = -(contentHeight - containerHeight) - scrollMarginBottom; // top limit
    //         maxY = 0; // bottom limit
    //     }

    //     const epsilon = 0.5;
    //     this.translateX = Math.min(Math.max(this.translateX, minX - epsilon), maxX + epsilon);
    //     this.translateY = Math.min(Math.max(this.translateY, minY - epsilon), maxY + epsilon);
    // }



    // // ✅ Center content initially
    // private centerContent() {
    //     var wrapper = document.getElementById('zoom-wrapper');
    //     var content = document.getElementById('zoom-content');
    //     if (!wrapper || !content) return;

    //     const containerWidth = wrapper.offsetWidth;
    //     const containerHeight = wrapper.offsetHeight;
    //     const contentWidth = content.scrollWidth * this.zoomLevel;
    //     const contentHeight = content.scrollHeight * this.zoomLevel;

    //     this.translateX = (containerWidth - contentWidth) / 2;
    //     // this.translateY = (containerHeight - contentHeight) / 2;
    //     this.translateY = 0;
    // }

    // ✅ Zoom

    // onWheelX(event: WheelEvent) {
    //     if (event.ctrlKey) {
    //         const newZoom =
    //             this.zoomLevel *
    //             (event.deltaY < 0 ? 1 + this.zoomStep : 1 - this.zoomStep);
    //         this.setZoom(newZoom, event.clientX, event.clientY);
    //     }
    // }

    // private firstWheel = true; // flag to run zoom only once

    // onWheelX(event: WheelEvent) {


    //     event.preventDefault();

    //     if (this.firstWheel) {
    //         this.firstWheel = false;
    //         this.zoomOutX();
    //     }

    //     if (event.ctrlKey) {
    //         const newZoom =
    //             this.zoomLevel *
    //             (event.deltaY < 0 ? 1 + this.zoomStep : 1 - this.zoomStep);
    //         this.setZoom(newZoom, event.clientX, event.clientY);
    //     } else {
    //         this.translateX -= event.deltaX;
    //         this.translateY -= event.deltaY;
    //         this.clampTranslate();
    //     }
    // }

    // --- Public Button Functions ---
    private lastX = 0;
    private lastY = 0;
    zoomInByButton(): void {
        // Zoom in uses the full zoom sensitivity step
        const zoomFactor = this.zoomSensitivity;
        let newScale = this.currentScale * zoomFactor;

        // Clamp the scale: Stops the zoom-in process after maxScale
        newScale = Math.min(newScale, this.maxScale);

        if (newScale == this.currentScale) return; // Stop if already at max scale

        // --- 1. Determine Pivot Point ---
        // For button clicks, the pivot should be the center of the container
        const pivotX = this.containerWidth / 2;
        const pivotY = this.containerHeight / 2;

        // --- 2. Adjust Translation ---
        this.adjustTranslationToPivot(pivotX, pivotY, newScale);

        this.currentScale = newScale;
        this.lastX = this.currentX;
        this.lastY = this.currentY;

        this.applyTransform();
    }

    zoomOutByButton(): void {
        // Zoom out uses the inverse zoom sensitivity step
        const zoomFactor = 1 / this.zoomSensitivity;
        let newScale = this.currentScale * zoomFactor;

        // Clamp the scale: Stops the zoom-out process after initialFitScale
        newScale = Math.max(newScale, this.initialFitScale);

        if (newScale == this.currentScale) return; // Stop if already at min scale

        // --- 1. Determine Pivot Point ---
        // For button clicks, the pivot should be the center of the container
        const pivotX = this.containerWidth / 2;
        const pivotY = this.containerHeight / 2;

        // --- 2. Adjust Translation ---
        this.adjustTranslationToPivot(pivotX, pivotY, newScale);

        this.currentScale = newScale;
        this.lastX = this.currentX;
        this.lastY = this.currentY;

        // Manual check and fit for smooth snap-back to initial fit
        if (this.currentScale <= this.initialFitScale) {
            this.fitContentInContainer(true);
        }

        this.applyTransform();
    }

    // // ---------------- Drag ----------------
    // private animationFrameId: number | null = null;
    // private pendingX: number = 0;
    // private pendingY: number = 0;

    // onPointerDown(event: PointerEvent) {
    //     this.isDragging = true;
    //     this.startX = event.clientX;
    //     this.startY = event.clientY;
    //     this.origX = this.translateX;
    //     this.origY = this.translateY;
    //     (event.target as HTMLElement).setPointerCapture(event.pointerId);
    // }

    // onPointerMove(event: PointerEvent) {
    //     if (!this.isDragging) return;

    //     const newX = this.origX + (event.clientX - this.startX);
    //     const newY = this.origY + (event.clientY - this.startY);

    //     this.queueTranslate(newX, newY); // animateTranslate already calls clamp
    // }


    // onPointerUp(event: PointerEvent) {
    //     this.isDragging = false;
    //     (event.target as HTMLElement).releasePointerCapture(event.pointerId);
    // }

    // ---------------- Mobile Pinch Zoom ----------------
    // private pinchActive: boolean = false;
    // private pinchStartTranslateX: number = 0;
    // private pinchStartTranslateY: number = 0;
    // private pinchMidpoint: { x: number; y: number } = { x: 0, y: 0 };


    // onTouchStart1(event: TouchEvent) {
    //     if (event.touches.length == 2) {
    //         event.preventDefault();
    //         this.pinchActive = true;

    //         this.initialDistance = this.getDistance(event.touches[0], event.touches[1]);
    //         this.initialZoom = this.zoomLevel;

    //         // store translation at start of pinch
    //         this.pinchStartTranslateX = this.translateX;
    //         this.pinchStartTranslateY = this.translateY;

    //         // midpoint between fingers
    //         this.pinchMidpoint = {
    //             x: (event.touches[0].clientX + event.touches[1].clientX) / 2,
    //             y: (event.touches[0].clientY + event.touches[1].clientY) / 2
    //         };
    //     } else if (event.touches.length == 1) {
    //         // single finger drag
    //         this.isDragging = true;
    //         this.startX = event.touches[0].clientX;
    //         this.startY = event.touches[0].clientY;
    //         this.origX = this.translateX;
    //         this.origY = this.translateY;
    //     }
    // }



    // private pendingZoom: number | null = null;
    // private pendingTranslateX: number | null = null;
    // private pendingTranslateY: number | null = null;
    // private rafId: number | null = null;
    // // For pinch zoom



    // onTouchMove1(event: TouchEvent) {
    //     if (this.pinchActive && event.touches.length == 2) {
    //         event.preventDefault();

    //         const currentDistance = this.getDistance(event.touches[0], event.touches[1]);
    //         let newZoom = this.initialZoom * (currentDistance / this.initialDistance);
    //         newZoom = Math.max(this.minZoom, Math.min(this.maxZoom, newZoom));

    //         const midpointX = (event.touches[0].clientX + event.touches[1].clientX) / 2;
    //         const midpointY = (event.touches[0].clientY + event.touches[1].clientY) / 2;

    //         const zoomRatio = newZoom / this.initialZoom;

    //         // calculate new translate relative to pinch start
    //         this.translateX = this.pinchStartTranslateX - (midpointX - this.pinchMidpoint.x) * (zoomRatio - 1);
    //         this.translateY = this.pinchStartTranslateY - (midpointY - this.pinchMidpoint.y) * (zoomRatio - 1);

    //         this.zoomLevel = newZoom;

    //         // ✅ Do NOT call clampTranslate here during pinch
    //         // We'll snap back on pinch end
    //     } else if (event.touches.length == 1 && this.isDragging) {
    //         // single finger drag
    //         const touch = event.touches[0];
    //         const newX = this.origX + (touch.clientX - this.startX);
    //         const newY = this.origY + (touch.clientY - this.startY);
    //         this.translateX = newX;
    //         this.translateY = newY;
    //         this.clampTranslate(); // clamp during drag is fine
    //     }
    // }



    // private applyPinchFrame() {
    //     if (
    //         this.pendingZoom == null ||
    //         this.pendingTranslateX == null ||
    //         this.pendingTranslateY == null
    //     ) {
    //         this.rafId = null;
    //         return;
    //     }

    //     this.zoomLevel = this.pendingZoom;
    //     this.translateX = this.pendingTranslateX;
    //     this.translateY = this.pendingTranslateY;

    //     this.clampTranslate();

    //     // reset for next frame
    //     this.pendingZoom = null;
    //     this.pendingTranslateX = null;
    //     this.pendingTranslateY = null;
    //     this.rafId = null;
    // }

    // onTouchEnd1(event: TouchEvent) {
    //     if (this.pinchActive) {
    //         this.pinchActive = false;
    //         this.snapBackToBounds(); // smooth snap-back after pinch
    //     }

    //     if (event.touches.length == 0) {
    //         this.isDragging = false;
    //     }
    // }

    // private snapBackToBounds() {
    //     const wrapper = document.getElementById('zoom-wrapper');
    //     const content = document.getElementById('zoom-content');
    //     if (!wrapper || !content) return;

    //     const containerWidth = wrapper.offsetWidth;
    //     const containerHeight = wrapper.offsetHeight;
    //     const contentWidth = content.offsetWidth * this.zoomLevel;
    //     const contentHeight = content.offsetHeight * this.zoomLevel;

    //     const baseMargin = 50;
    //     const scrollMarginBottom = Math.max(10, baseMargin / this.zoomLevel);

    //     const minX = containerWidth - contentWidth;
    //     const maxX = 0;
    //     const minY = -(contentHeight - containerHeight) - scrollMarginBottom;
    //     const maxY = 0;

    //     // Clamp instantly (or add requestAnimationFrame for smooth animation)
    //     this.translateX = Math.min(Math.max(this.translateX, minX), maxX);
    //     this.translateY = Math.min(Math.max(this.translateY, minY), maxY);
    // }


    // // Core fix: zoom around midpoint (no drift)
    // private setZoomWithMidpoint(newZoom: number, midX: number, midY: number) {
    //     const wrapper = document.getElementById('zoom-wrapper');
    //     const content = document.getElementById('zoom-content');
    //     if (!wrapper || !content) return;

    //     const rect = content.getBoundingClientRect();
    //     const offsetX = midX - rect.left;
    //     const offsetY = midY - rect.top;

    //     const zoomRatio = newZoom / this.zoomLevel;

    //     // Adjust translation so midpoint stays fixed
    //     this.translateX -= (offsetX * (zoomRatio - 1));
    //     this.translateY -= (offsetY * (zoomRatio - 1));

    //     this.zoomLevel = newZoom;
    //     this.clampTranslate();
    // }

    // // ---------------- Smooth Animation ----------------
    // private queueTranslate(newX: number, newY: number) {
    //     this.pendingX = newX;
    //     this.pendingY = newY;

    //     if (this.animationFrameId) return; // prevent multiple RAFs

    //     this.animationFrameId = requestAnimationFrame(() => {
    //         this.translateX = this.pendingX;
    //         this.translateY = this.pendingY;
    //         this.clampTranslate();
    //         this.animationFrameId = null;
    //     });
    // }


    // // ---------------- Drag ----------------
    // onPointerDown(event: PointerEvent) {
    //     this.isDragging = true;
    //     this.startX = event.clientX;
    //     this.startY = event.clientY;
    //     this.origX = this.translateX;
    //     this.origY = this.translateY;
    //     (event.target as HTMLElement).setPointerCapture(event.pointerId);
    // }

    // onPointerMove(event: PointerEvent) {
    //     if (!this.isDragging) return;

    //     const newX = this.origX + (event.clientX - this.startX);
    //     const newY = this.origY + (event.clientY - this.startY);

    //     this.animateTranslate(newX, newY);
    // }

    // onPointerUp(event: PointerEvent) {
    //     this.isDragging = false;
    //     (event.target as HTMLElement).releasePointerCapture(event.pointerId);
    // }
    // // ---------------- Mobile Pinch Zoom ----------------
    // private ongoingTouches: Map<number, Touch> = new Map();
    // onTouchStart1(event: TouchEvent) {
    //     if (event.touches.length == 2) {
    //         this.initialDistance = this.getDistance(event.touches[0], event.touches[1]);
    //         this.initialZoom = this.zoomLevel;
    //     } else if (event.touches.length == 1) {
    //         this.isDragging = true;
    //         this.startX = event.touches[0].clientX;
    //         this.startY = event.touches[0].clientY;
    //         this.origX = this.translateX;
    //         this.origY = this.translateY;
    //     }
    // }

    // private lastTouchDistance = 0; // NEW

    // onTouchMove1(event: TouchEvent) {
    //     if (event.touches.length == 2) {
    //         event.preventDefault();

    //         const currentDistance = this.getDistance(event.touches[0], event.touches[1]);
    //         let newZoom = this.initialZoom * (currentDistance / this.initialDistance);

    //         // Skip tiny changes
    //         if (Math.abs(newZoom - this.zoomLevel) < 0.001) return;

    //         newZoom = Math.max(this.minZoom, Math.min(this.maxZoom, newZoom));

    //         const midpointX = (event.touches[0].clientX + event.touches[1].clientX) / 2;
    //         const midpointY = (event.touches[0].clientY + event.touches[1].clientY) / 2;

    //         // Directly apply zoom for instant response
    //         this.setZoom(newZoom, midpointX, midpointY);
    //     } else if (event.touches.length == 1 && this.isDragging) {
    //         const touch = event.touches[0];
    //         this.translateX = this.origX + (touch.clientX - this.startX);
    //         this.translateY = this.origY + (touch.clientY - this.startY);

    //         this.clampTranslate();
    //     }
    // }


    // onTouchEnd1(event: TouchEvent) {
    //     if (event.touches.length < 2) {
    //         this.initialDistance = 0;
    //         this.initialZoom = this.zoomLevel;
    //         this.lastTouchDistance = 0; // RESET here to stop flicker
    //     }
    //     if (event.touches.length == 0) {
    //         this.isDragging = false;
    //     }
    // }

    // // ---------------- Helpers ----------------
    // // private animateTranslate(newX: number, newY: number) {
    // //   // Remove rounding for smoother drag
    // //   if (!this.isAnimating) {
    // //     this.isAnimating = true;
    // //     requestAnimationFrame(() => {
    // //       this.translateX = newX;
    // //       this.translateY = newY;
    // //       this.clampTranslate();
    // //       this.isAnimating = false;
    // //     });
    // //   }
    // // }

    // private animateTranslate(newX: number, newY: number) {
    //     requestAnimationFrame(() => {
    //         this.translateX = newX;
    //         this.translateY = newY;
    //         this.clampTranslate();
    //     });
    // }



    // private getDistance(touch1: Touch, touch2: Touch): number {
    //     const dx = touch2.clientX - touch1.clientX;
    //     const dy = touch2.clientY - touch1.clientY;
    //     return Math.sqrt(dx * dx + dy * dy);
    // }



    // --- STATE PROPERTIES ---
    private zoomSensitivity = 1.1;
    private containerWidth = 0;
    private containerHeight = 0;
    private contentWidth = 0;
    private contentHeight = 0;
    private currentX = 0;
    private currentY = 0;
    private currentScale = 1;
    private targetScale = 1;
    private initialFitScale = 1;
    private maxScale = 1.6;
    transform = 'translate3d(0, 0, 0) scale(0.5)';

    // --- INTERACTION & ANIMATION STATE ---
    private evCache: PointerEvent[] = [];
    private draggingPointerId: number | null = null;
    private isRightDragActive = false;
    private isInteracting = false; // Flag for active drag/pinch

    private startPanX = 0;
    private startPanY = 0;
    private startTranslateX = 0;
    private startTranslateY = 0;
    private lastPivotX = 0;
    private lastPivotY = 0;
    private prevDiff = -1;

    // --- MOMENTUM STATE ---
    private lastMoveTime = 0;
    private lastMoveX = 0;
    private lastMoveY = 0;
    private velocityX = 0;
    private velocityY = 0;
    private bounceStrength = 0.35; // Renamed from 0.35, was 0.35

    // --- ANIMATION FRAME IDs ---
    private zoomFrame: number | null = null;
    private momentumFrame: number | null = null;
    private bounceFrame: number | null = null;
    private rAF: number | null = null; // Main interaction loop



    // --------------------------------------------------------------------------------
    // --- HOST LISTENERS (EVENT HANDLERS) ---
    // --------------------------------------------------------------------------------

    @HostListener('document:contextmenu', ['$event'])
    onContextMenu(event: MouseEvent) {
        if (this.activeStep == 3 && this.Hoisting_Type == 'C' && this.istugoz == false) {
            if (this.isRightDragActive) {
                event.preventDefault();
            }
        }
    }

    @HostListener('window:resize', ['$event'])
    onResize(event: Event) {
        this.updateContainerDimensions();
        this.fitContentInContainer();
    }

    @HostListener('wheel', ['$event'])
    onWheel(event: WheelEvent) {
        const wrapper = document.getElementById('zoom-wrapper');
        if (!wrapper || !wrapper.contains(event.target as Node)) {
            return;
        }
        event.preventDefault();

        if (this.activeStep == 3 && this.Hoisting_Type == 'C' && this.istugoz == false) {
            const zoomFactor = event.deltaY < 0 ? this.zoomSensitivity : 1 / this.zoomSensitivity;
            let newScale = this.targetScale * zoomFactor;
            newScale = Math.max(this.initialFitScale, Math.min(newScale, this.maxScale));

            if (Math.abs(newScale - this.targetScale) < 0.001) return;
            this.targetScale = newScale;

            const rect = wrapper.getBoundingClientRect();
            this.lastPivotX = event.clientX - rect.left;
            this.lastPivotY = event.clientY - rect.top;

            // Stop other animations
            this.cancelAllAnimations();

            // Start smooth zoom
            this.startZoomAnimation();
        }
    }


    pointerDown(event: PointerEvent) {
        this.zone.runOutsideAngular(() => {
            const wrapper = document.getElementById('zoom-wrapper');
            if (!wrapper || !wrapper.contains(event.target as Node)) {
                return;
            }

            if (this.activeStep == 3 && this.Hoisting_Type == 'C' && this.istugoz == false) {
                event.preventDefault();
                this.evCache.push(event);
                (event.target as Element).setPointerCapture?.(event.pointerId);

                // Stop any running animations
                this.cancelAllAnimations();
                this.targetScale = this.currentScale;

                if (this.draggingPointerId == null) {
                    this.draggingPointerId = event.pointerId;
                    this.isRightDragActive = event.button == 2;

                    this.startPanX = event.clientX;
                    this.startPanY = event.clientY;
                    this.startTranslateX = this.currentX;
                    this.startTranslateY = this.currentY;

                    // Reset velocity
                    this.velocityX = 0;
                    this.velocityY = 0;
                    this.lastMoveTime = performance.now();
                    this.lastMoveX = event.clientX;
                    this.lastMoveY = event.clientY;
                }

                // Multi-touch setup
                if (this.evCache.length == 2) {
                    // *** MODIFICATION 1: Reset dragging state when pinch starts ***
                    this.draggingPointerId = null;

                    this.prevDiff = this.getDistance(this.evCache[0], this.evCache[1]);
                    const avgX = (this.evCache[0].clientX + this.evCache[1].clientX) / 2;
                    const avgY = (this.evCache[0].clientY + this.evCache[1].clientY) / 2;
                    const rect = wrapper!.getBoundingClientRect();
                    this.lastPivotX = avgX - rect.left;
                    this.lastPivotY = avgY - rect.top;
                    this.targetScale = this.currentScale;
                }

                // **PERF: Start the rAF loop**
                if (!this.isInteracting) {
                    this.isInteracting = true;
                    this.rAF = requestAnimationFrame(this.animationLoop);
                }
            }
        });
    }

    // Refactored pointerMove method
    pointerMove(event: PointerEvent) {
        event.preventDefault();

        const index = this.evCache.findIndex(c => c.pointerId == event.pointerId);
        if (index == -1) return; // Not an active pointer
        this.evCache[index] = event;

        const now = performance.now();

        // --- Pinch zoom (Priority) ---
        if (this.evCache.length == 2) {
            const curDiff = this.getDistance(this.evCache[0], this.evCache[1]);

            if (this.prevDiff > 0) {
                let zoomFactor = curDiff / this.prevDiff;
                const pinchDamping = 0.5;

                zoomFactor = zoomFactor > 1
                    ? 1 + (zoomFactor - 1) * this.zoomSensitivity * pinchDamping
                    : 1 - (1 - zoomFactor) * this.zoomSensitivity * pinchDamping;

                let newScale = this.currentScale * zoomFactor;
                newScale = Math.max(this.initialFitScale, Math.min(newScale, this.maxScale));

                if (newScale != this.currentScale) {
                    this.adjustTranslationToPivot(this.lastPivotX, this.lastPivotY, newScale);
                    this.currentScale = newScale;
                    this.targetScale = newScale;
                }
                this.prevDiff = curDiff;
            }
        }
        // --- Single pointer drag ---
        else if (
            // *** MODIFICATION 2: Check strictly for evCache.length == 1 ***
            this.evCache.length == 1 &&
            this.draggingPointerId == event.pointerId &&
            this.currentScale > this.initialFitScale + 0.001
        ) {
            // ... (rest of the drag logic remains the same, calculating position and velocity) ...

            const rawOffsetX = event.clientX - this.startPanX;
            const rawOffsetY = event.clientY - this.startPanY;

            const adjustedOffsetX = rawOffsetX / this.currentScale;
            const adjustedOffsetY = rawOffsetY / this.currentScale;

            const idealX = this.startTranslateX + adjustedOffsetX;
            const idealY = this.startTranslateY + adjustedOffsetY;

            const bounds = this.getClampedPosition(idealX, idealY);

            // ... (removed bounce calculation for brevity, assuming hard clamping or no-bounce logic is used) ...

            // Set the final position (state only)
            this.currentX = bounds.x; // Use hard-clamped position
            this.currentY = bounds.y;

            // Velocity tracking
            const deltaTime = now - this.lastMoveTime;
            if (deltaTime > 0) {
                this.velocityX = (event.clientX - this.lastMoveX) / deltaTime;
                this.velocityY = (event.clientY - this.lastMoveY) / deltaTime;
            }
            this.lastMoveTime = now;
            this.lastMoveX = event.clientX;
            this.lastMoveY = event.clientY;
        }
    }

    pointerUp(event: PointerEvent) {
        (event.target as Element).releasePointerCapture?.(event.pointerId);
        const index = this.evCache.findIndex(c => c.pointerId == event.pointerId);
        if (index > -1) this.evCache.splice(index, 1);
        if (this.evCache.length < 2) this.prevDiff = -1;

        if (this.draggingPointerId == event.pointerId) {
            this.draggingPointerId = null;
            this.isRightDragActive = false;
        }

        // **PERF: Stop the rAF loop if no pointers are left**
        if (this.evCache.length == 0) {
            this.isInteracting = false;
            // The loop will see this flag and stop itself
        }

        this.targetScale = this.currentScale;

        // Start momentum or bounce back
        if (Math.abs(this.velocityX) > 0.01 || Math.abs(this.velocityY) > 0.01) {
            this.startMomentum();
        } else {
            this.startBounceBack();
        }

        if (this.currentScale < this.initialFitScale) {
            this.fitContentInContainer(true);
        }
    }

    // --------------------------------------------------------------------------------
    // --- ANIMATION AND TRANSFORM UTILITIES ---
    // --------------------------------------------------------------------------------

    /**
     * **NEW:** Main rAF loop for active dragging and pinching.
     * Reads state from pointerMove and applies transform.
     */
    private animationLoop = () => {
        if (!this.isInteracting) {
            this.rAF = null;
            return; // Stop the loop
        }

        this.applyTransform();
        this.rAF = requestAnimationFrame(this.animationLoop);
    };

    /**
     * **NEW:** Stops all running animations.
     */
    private cancelAllAnimations() {
        if (this.momentumFrame) cancelAnimationFrame(this.momentumFrame);
        if (this.bounceFrame) cancelAnimationFrame(this.bounceFrame);
        if (this.zoomFrame) cancelAnimationFrame(this.zoomFrame);
        if (this.rAF) cancelAnimationFrame(this.rAF);

        this.momentumFrame = null;
        this.bounceFrame = null;
        this.zoomFrame = null;
        this.rAF = null;
        this.isInteracting = false;
    }

    private startZoomAnimation() {
        if (this.zoomFrame) cancelAnimationFrame(this.zoomFrame);

        const step = () => {
            const easingFactor = 0.3;
            const newScale = this.currentScale + (this.targetScale - this.currentScale) * easingFactor;

            if (Math.abs(this.targetScale - newScale) < 0.005) {
                this.currentScale = this.targetScale;
                this.adjustTranslationToPivot(this.lastPivotX, this.lastPivotY, this.currentScale);
                this.applyTransform();
                this.zoomFrame = null;
                this.startBounceBack(); // Snap to edges after zoom
                return;
            }

            this.adjustTranslationToPivot(this.lastPivotX, this.lastPivotY, newScale);
            this.currentScale = newScale;
            this.applyTransform();

            this.zoomFrame = requestAnimationFrame(step);
        };
        this.zoomFrame = requestAnimationFrame(step);
    }

    private startMomentum() {
        if (this.momentumFrame) cancelAnimationFrame(this.momentumFrame);
        const friction = 0.95;
        const minVelocity = 0.02;

        const step = () => {
            this.currentX += (this.velocityX * 16) / this.currentScale;
            this.currentY += (this.velocityY * 16) / this.currentScale;

            // **PERF: Use new clamping function**
            const bounds = this.getClampedPosition(this.currentX, this.currentY);
            const outsideX = this.currentX != bounds.x;
            const outsideY = this.currentY != bounds.y;

            if (outsideX) this.velocityX *= -0.4; // Bounce
            if (outsideY) this.velocityY *= -0.4; // Bounce

            this.applyTransform();

            this.velocityX *= friction;
            this.velocityY *= friction;

            if (
                Math.abs(this.velocityX) > minVelocity ||
                Math.abs(this.velocityY) > minVelocity
            ) {
                this.momentumFrame = requestAnimationFrame(step);
            } else {
                this.momentumFrame = null;
                this.startBounceBack();
            }
        };
        this.momentumFrame = requestAnimationFrame(step);
    }

    private startBounceBack() {
        if (this.bounceFrame) cancelAnimationFrame(this.bounceFrame);

        // **PERF: Use new clamping function**
        const bounds = this.getClampedPosition(this.currentX, this.currentY);
        const dx = bounds.x - this.currentX;
        const dy = bounds.y - this.currentY;

        if (Math.abs(dx) < 0.5 && Math.abs(dy) < 0.5) {
            // Already in bounds, just apply to be safe
            this.currentX = bounds.x;
            this.currentY = bounds.y;
            this.applyTransform();
            return;
        }

        const duration = 500;
        const startTime = performance.now();
        const startX = this.currentX;
        const startY = this.currentY;

        const animate = (now: number) => {
            const progress = Math.min((now - startTime) / duration, 1);
            const ease = 1 - Math.pow(1 - progress, 3); // easeOutCubic

            this.currentX = startX + dx * ease;
            this.currentY = startY + dy * ease;
            this.applyTransform();

            if (progress < 1) {
                this.bounceFrame = requestAnimationFrame(animate);
            } else {
                this.bounceFrame = null;
                this.currentX = bounds.x;
                this.currentY = bounds.y;
                this.applyTransform();
            }
        };
        this.bounceFrame = requestAnimationFrame(animate);
    }

    /**
     * **PERF: Simplified**
     * Applies the current state to the DOM.
     * This function no longer performs any calculations.
     */
    private applyTransform(): void {
        this.transform = `translate3d(${this.currentX}px, ${this.currentY}px, 0) scale(${this.currentScale})`;
    }

    // --------------------------------------------------------------------------------
    // --- DIMENSION AND CLAMP UTILITIES ---
    // --------------------------------------------------------------------------------

    private updateContainerDimensions(): void {
        const wrapper = document.getElementById('zoom-wrapper');
        const content = document.getElementById('zoom-content');
        if (!wrapper || !content) return;

        this.containerWidth = wrapper.offsetWidth;
        this.containerHeight = wrapper.offsetHeight;
        this.contentWidth = content.scrollWidth;
        this.contentHeight = content.scrollHeight;
    }

    private fitContentInContainer(forceReset = false): void {
        if (!this.contentWidth || !this.containerWidth) return;
        const scaleX = this.containerWidth / this.contentWidth;
        const scaleY = this.containerHeight / this.contentHeight;
        this.initialFitScale = Math.min(scaleX, scaleY);

        if (forceReset || this.currentScale <= this.initialFitScale + 0.0001) {
            this.currentScale = this.initialFitScale;
            this.targetScale = this.initialFitScale;
            const scaledW = this.contentWidth * this.currentScale;
            const scaledH = this.contentHeight * this.currentScale;
            this.currentX = (this.containerWidth - scaledW) / 2;
            this.currentY = (this.containerHeight - scaledH) / 2;
        }

        // Ensure final position is valid
        this.startBounceBack();
    }

    /**
     * **NEW: Replaces getBoundedPosition and clampPosition**
     * Calculates the "hard" boundaries for the content.
     * If content is smaller than the container, the boundary is the center.
     * If content is larger, the boundary is the container edge.
     */
    private getClampedPosition(x: number, y: number): { x: number; y: number } {
        const scaledW = this.contentWidth * this.currentScale;
        const scaledH = this.contentHeight * this.currentScale;

        const minX = Math.min(0, this.containerWidth - scaledW);
        const minY = Math.min(0, this.containerHeight - scaledH);
        const maxX = Math.max(0, this.containerWidth - scaledW);
        const maxY = Math.max(0, this.containerHeight - scaledH);

        const centerX = (this.containerWidth - scaledW) / 2;
        const centerY = (this.containerHeight - scaledH) / 2;

        return {
            x: scaledW <= this.containerWidth ? centerX : Math.min(Math.max(x, minX), maxX),
            y: scaledH <= this.containerHeight ? centerY : Math.min(Math.max(y, minY), maxY)
        };
    }

    private adjustTranslationToPivot(pivotX: number, pivotY: number, newScale: number): void {
        const relX = (pivotX - this.currentX) / this.currentScale;
        const relY = (pivotY - this.currentY) / this.currentScale;
        let nextX = pivotX - relX * newScale;
        let nextY = pivotY - relY * newScale;

        // 1. Set the scale temporarily to calculate the new bounds
        const originalScale = this.currentScale;
        this.currentScale = newScale;

        // 2. Clamp the proposed new position
        const clampedPos = this.getClampedPosition(nextX, nextY);

        // 3. Restore the scale and set the clamped position
        this.currentScale = originalScale; // Restore to currentScale (if still mid-zoom) or keep newScale (if final)

        // For simplicity in the animation loop, let's just update the state here:
        this.currentX = clampedPos.x;
        this.currentY = clampedPos.y;

    }

    private getDistance(p1: PointerEvent, p2: PointerEvent): number {
        return Math.hypot(p2.clientX - p1.clientX, p2.clientY - p1.clientY);
    }


    totalTime = 10 * 60; // 10 minutes in seconds
    remainingTime2 = this.totalTime;
    timerInterval: any;
    displayTime = '10:00';


    startTimer3(): void {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
        this.updateDisplayTime();
        this.timerInterval = setInterval(() => {
            if (this.remainingTime2 > 0) {
                this.remainingTime2--;
                this.updateDisplayTime();
            } else {
                this.stopTimer();
                window.location.reload();
            }
        }, 1000);
    }

    updateDisplayTime(): void {
        const minutes = Math.floor(this.remainingTime2 / 60);
        const seconds = this.remainingTime2 % 60;
        this.displayTime = `${this.pad2(minutes)} : ${this.pad2(seconds)}`;
    }

    pad2(num: number): string {
        return num < 10 ? '0' + num : num.toString();
    }

    stopTimer(): void {
        if (this.timerInterval) {
            clearInterval(this.timerInterval);
            this.timerInterval = null;
        }
    }

    generateQRWithLogo(qrText: string, logoUrl: string): Promise<string> {
        return new Promise((resolve, reject) => {

            const size = 300;
            const dpr = window.devicePixelRatio || 1;

            QRCode.toDataURL(qrText, {
                errorCorrectionLevel: 'H',
                margin: 2,
                width: size * dpr
            }).then(qrUrl => {

                const qrImg = new Image();
                const logoImg = new Image();

                qrImg.src = qrUrl;
                logoImg.src = logoUrl;
                // console.log('qrUrl', qrUrl)
                qrImg.onload = () => {
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d')!;

                    canvas.width = size * dpr;
                    canvas.height = size * dpr;
                    canvas.style.width = `${size}px`;
                    canvas.style.height = `${size}px`;

                    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
                    ctx.imageSmoothingEnabled = false;

                    // Draw QR (crisp)
                    ctx.drawImage(qrImg, 0, 0, size, size);

                    logoImg.onload = () => {
                        const logoSize = size * 0.22; // 22%
                        const x = (size - logoSize) / 2;
                        const y = (size - logoSize) / 2;

                        // White background (important)
                        ctx.fillStyle = '#ffffff';
                        ctx.fillRect(x - 6, y - 6, logoSize + 12, logoSize + 12);

                        // Enable smoothing only for logo
                        ctx.imageSmoothingEnabled = true;
                        ctx.imageSmoothingQuality = 'high';

                        ctx.drawImage(logoImg, x, y, logoSize, logoSize);

                        resolve(canvas.toDataURL('image/png'));
                    };

                    logoImg.onerror = reject;
                };

                qrImg.onerror = reject;
            }).catch(reject);
        });
    }


}
// Global listener (must be outside the component class)
const GLOBAL_TAB_CHANNEL = new BroadcastChannel("TAB_SESSION_CHANNEL_V1");

// Respond to PING messages from new/duplicate tabs
GLOBAL_TAB_CHANNEL.onmessage = (event: any) => {
    if (event?.data?.type == "PING") {
        GLOBAL_TAB_CHANNEL.postMessage({ type: "PONG" });
    }
};
// Helper to convert "06:00 PM" → "18:00" for correct sorting
function to24Hour(time: string): string {
    const [timePart, period] = time.split(' ');
    let [hours, minutes] = timePart.split(':').map(Number);
    if (period === 'AM' && hours === 12) hours = 0;
    else if (period === 'PM' && hours !== 12) hours += 12;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}
function getEarliestDt(venues: any[]): string {
    return venues.reduce((min: string, v: any) => {
        const dt = `${v.EARLIEST_SHOW_DATE} ${to24Hour(v.EARLIEST_SHOW_TIME)}`;
        return !min || dt < min ? dt : min;
    }, '');
}

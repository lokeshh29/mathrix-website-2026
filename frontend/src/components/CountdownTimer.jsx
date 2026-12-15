import React, { useState, useEffect } from 'react';

const TimerBox = ({ label, value }) => (
    <div>
        <strong>{String(value).padStart(2, '0')}</strong>
        <span>{label}</span>
    </div>
);

const CountdownTimer = () => {
    const calculateTimeLeft = () => {
        try {
            const difference = +new Date("2027-02-05T00:00:00+05:30") - +new Date();
            let timeLeft = {
                days: 0,
                hours: 0,
                minutes: 0,
                seconds: 0
            };

            if (difference > 0) {
                timeLeft = {
                    days: Math.floor(difference / (1000 * 60 * 60 * 24)),
                    hours: Math.floor((difference / (1000 * 60 * 60)) % 24),
                    minutes: Math.floor((difference / 1000 / 60) % 60),
                    seconds: Math.floor((difference / 1000) % 60)
                };
            }
            return timeLeft;
        } catch (error) {
            console.error("Timer calculation error:", error);
            return { days: 0, hours: 0, minutes: 0, seconds: 0 };
        }
    };

    const [timeLeft, setTimeLeft] = useState(calculateTimeLeft());

    useEffect(() => {
        const timer = setInterval(() => {
            setTimeLeft(calculateTimeLeft());
        }, 1000);

        return () => clearInterval(timer);
    }, []);

    return (
        <div className="timer" data-reveal>
            <TimerBox label="Days" value={timeLeft.days} />
            <TimerBox label="Hours" value={timeLeft.hours} />
            <TimerBox label="Minutes" value={timeLeft.minutes} />
            <TimerBox label="Seconds" value={timeLeft.seconds} />
        </div>
    );
};

export default CountdownTimer;

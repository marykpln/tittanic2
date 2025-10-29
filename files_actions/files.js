import fs from 'node:fs';

function* parseCSV(data) {
    const lines = data.trim().split(/\r?\n/);

    const rawHeaders = lines.shift();
    const headers = rawHeaders.match(/(?:\"([^\"]*)\"|([^,]+))/g)
        .map(h => h.replace(/^"|"$/g, ''));

    const renameHeaders = {
        PassengerId: 'PassengerId',
        Survived: 'Survived',
        Pclass: 'Class of Travel',
        Name: 'Name of Passenger',
        Sex: 'Gender',
        Age: 'Age of Passengers',
        SibSp: 'Number of Sibling/Spouse aboard',
        Parch: 'Number of Parent/Child aboard',
        Ticket: 'Ticket',
        Fare: 'Fare',
        Cabin: 'Cabin',
        Embarked: 'The port in which a passenger has embarked'
    };

    for (const line of lines) {
        const cells = [];
        let current = '';
        let inQuotes = false;

        for (let i = 0; i < line.length; i++) {
            const char = line[i];

            if (char === '"' && line[i+1] === '"') {
                current += '"';
                i++;
            } else if (char === '"') {
                inQuotes = !inQuotes;
            } else if (char === ',' && !inQuotes) {
                cells.push(current);
                current = '';
            } else {
                current += char;
            }
        }
        cells.push(current);

        const row = {};
        headers.forEach((key, i) => {
            const renamedKey = renameHeaders[key] || key;
            let value = cells[i] ?? '';

            if (['PassengerId', 'Pclass', 'SibSp', 'Parch'].includes(key)) {
                value = parseInt(value, 10);
                if (isNaN(value)) value = null;
            } else if (['Age', 'Fare'].includes(key)) {
                value = parseFloat(value);
                if (isNaN(value)) value = null;
            } else if (key === 'Survived') {
                value = value === '1' ? 'Survived' : 'Not Survived';
            } else if (key === 'Embarked') {
               if (value === 'C') {
                   value = 'Cherbourg'
               } else if (value === 'S') {
                   value = 'Southampton'
                } else if (value === 'Q') {
                   value = 'Queenstown'
               }
            }

            row[renamedKey] = value;
        });

        yield row;
    }
}

fs.readFile('./train.csv', 'utf8', (err, data) => {
    if (err) return console.error(err);

    let totalFare = 0;

    const fareTotals = {
        1: { sum: 0, count: 0 },
        2: { sum: 0, count: 0 },
        3: { sum: 0, count: 0 }
    };


    const survivedCount = { Survived: 0, 'Not Survived': 0 };

    const survivedGroups = {
        Male: { Survived: 0, 'Not Survived': 0 },
        Female: { Survived: 0, 'Not Survived': 0 },
        Children: { Survived: 0, 'Not Survived': 0 }
    };

    for (const p of parseCSV(data)) {
        if (p.Fare != null) totalFare += p.Fare;

        const cls = p['Class of Travel'];
        if ([1, 2, 3].includes(cls) && p.Fare != null) {
            fareTotals[cls].sum += p.Fare;
            fareTotals[cls].count++;
        }

        if (p.Survived === 'Survived' || p.Survived === 'Not Survived') {
            survivedCount[p.Survived]++;
        }

        const age = p['Age of Passengers'];
        const gender = p.Gender;
        if (age != null && age < 18) {
            survivedGroups.Children[p.Survived]++;
        } else if (gender === 'male') {
            survivedGroups.Male[p.Survived]++;
        } else if (gender === 'female') {
            survivedGroups.Female[p.Survived]++;
        }
    }

    const averageFare = {};
    for (const cls of [1, 2, 3]) {
        averageFare[cls] = fareTotals[cls].count ? fareTotals[cls].sum / fareTotals[cls].count : 0;
    }

    console.log('1. Total Fare:', totalFare);
    console.log('2. Average Fare per class:', averageFare);
    console.log('3. Total Survived / Not Survived:', survivedCount);
    console.log('4. Survived / Not Survived by group (Male, Female, Children < 18):', survivedGroups);
});






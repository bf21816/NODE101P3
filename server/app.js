require('dotenv').config(); // This loads the .env file
const express = require('express');
const morgan = require('morgan');
const axios = require('axios');

const app = express();

app.use(morgan('dev'));

const cache = {};
const time = 86400000; // 24 hrs in milliseconds

app.get('/', (req, res) =>{
    // Identify the search parameter (either 'i' for ID or 't' for Title)
    const queryParam = req.query.i || req.query.t;
    const key = queryParam ? queryParam.toLowerCase() : null;

    // Handle cases where no query is provided
    if(!key){
        return res.status(400).send('Please provide a movie ID (i) or Title (t)');
    }

    const cachedItem = cache[key];
    const now = Date.now();
    // CHECK CACHE + CHECK AGE
    if (cachedItem && (now - cachedItem.timestamp) < time){
        console.log('Serving from cache...');
        return res.status(200).json(cachedItem.data);
    }

    // Cache Miss: If not in cache, use Axios to fetch from OMDb
    console.log('Fetching from OMDB API...');
    axios.get('http://www.omdbapi.com/', {
        params: {
            apikey: process.env.API_KEY, // Reference the variable in .env here
            i: req.query.i,
            t: req.query.t
        }
    })
    .then(response => {
        // Store the successful response and timestamp in cache object
        cache[key] = {
            data: response.data,
            timestamp: Date.now()
        };
        res.status(200).json(response.data); // Send the data back to the user
    })
    .catch(error => {
        console.error(error);
        res.status(500).send('Error fetching data from OMDB');
    });
});

module.exports = app; // This makes 'app' available to other files
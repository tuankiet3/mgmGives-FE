pipeline {
    agent { label 'linux-node' }

    tools {
        nodejs 'Node22'
    }

    environment {
        COMPOSE_FILE = 'docker-compose.yml'
    }

    stages {
        stage('Checkout') {
            steps {
                checkout scm
            }
        }

        stage('Install Dependencies') {
            steps {
                sh 'npm ci'
            }
        }

        stage('Biome Check') {
            steps {
                sh 'npm run check'
            }
        }

        stage('Verify') {
            steps {
                sh 'npm run build'
            }
        }

        stage('Build') {
            steps {
                sh "docker compose -f ${COMPOSE_FILE} build"
            }
        }

        stage('Push') {
            steps {
                echo 'Push stage is skipped because Docker registry is not configured yet.'
            }
        }

        stage('Deploy') {
            steps {
                sh "docker compose -f ${COMPOSE_FILE} up -d"
                sh 'docker ps'
            }
        }
    }

    post {
        success {
            echo 'Frontend CI/CD pipeline completed successfully.'
        }

        failure {
            echo 'Frontend CI/CD pipeline failed.'
        }
    }
}
